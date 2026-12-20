// Where the model is loaded from. Default: the copy shipped with the app.
// For a release, point this to the commit-pinned Hugging Face URL (see RELEASE.md), for example:
//   modelBase: "https://huggingface.co/<user>/<repo>/resolve/<commit>/"
// (the folder must serve both model.onnx and config.json)
// Rollback: point modelBase to the previous pinned commit, or set it to null to switch the model off (v1 rules).
window.PRIMER_CONFIG = { modelBase: "https://huggingface.co/osmnalnda/primer-risk/resolve/db8a267bd278c110429a115d55134b42d8ccc6df/" };
