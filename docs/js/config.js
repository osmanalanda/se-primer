// Where the model is loaded from. Default: the copy shipped with the app.
// For a release, point this to the commit-pinned Hugging Face URL (see RELEASE.md), for example:
//   modelBase: "https://huggingface.co/<user>/<repo>/resolve/<commit>/"
// (the folder must serve both model.onnx and config.json)
// Rollback: point modelBase to the previous pinned commit, or set it to null to switch the model off (v1 rules).
window.PRIMER_CONFIG = { modelBase: "model/" };
