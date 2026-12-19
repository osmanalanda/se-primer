/**
 * Browser inference with onnxruntime-web. The model and its contract (config.json) are loaded from
 * `modelBase` (default "model/"). To use a commit-pinned Hugging Face URL, set it in config.js (see RELEASE.md).
 * The contract is checked: feature names and order must equal the engine's FEATURE_NAMES, otherwise loading fails
 * and the game continues with the v1 rules.
 */
(function (root) {
  "use strict";
  const P = root.PRIMER;

  let loading = null;   // Promise<{session, config}>

  /** Loads the config (contract) and the ONNX session once. */
  function load() {
    if (loading) return loading;
    const cfg = root.PRIMER_CONFIG || {};
    const base = cfg.modelBase === undefined ? "model/" : cfg.modelBase;
    loading = (async () => {
      if (base === null) throw new Error("model disabled by configuration (rollback to the v1 rules)");
      if (!root.ort) throw new Error("onnxruntime-web not loaded");
      // must be an absolute URL: onnxruntime-web import()s the wasm glue file and a relative path would be read as a bare module name
      root.ort.env.wasm.wasmPaths = new URL("vendor/ort/", document.baseURI).href;
      root.ort.env.wasm.numThreads = 1;      // no SharedArrayBuffer / cross-origin isolation needed
      root.ort.env.wasm.proxy = false;
      const config = await (await fetch(base + "config.json")).json();
      const names = config.girdi.ozellikler.map((f) => f.ad);
      if (JSON.stringify(names) !== JSON.stringify(P.engine.FEATURE_NAMES)) throw new Error("model contract does not match the app");
      const session = await root.ort.InferenceSession.create(base + "model.onnx", { executionProviders: ["wasm"] });
      return { session, config };
    })();
    return loading;
  }

  /** P(riskli) for one feature vector (length 7). Uses the contract's input and output names. */
  async function predict(vector) {
    const { session, config } = await load();
    const input = new root.ort.Tensor("float32", Float32Array.from(vector), [1, vector.length]);
    const out = await session.run({ [config.girdi.ad]: input });
    return Number(out[config.cikti.ad].data[1]);
  }

  /** Policy threshold from the contract (spec.md section 10). */
  async function threshold() { return (await load()).config.politika.destek_modu_esigi; }

  root.PRIMER = Object.assign(root.PRIMER || {}, { model: { load, predict, threshold } });
})(window);
