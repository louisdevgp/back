const documentsService = require("../services/documents.services");

exports.upload = async (req, res) => {
  try {
    const agentId = req.user.agentId; // adapte si ton token contient agentId
    const doc = await documentsService.createDocumentFromUpload({
      file: req.file,
      body: req.body,
      upload_by_id: agentId,
    });
    res.json({ success: true, data: doc });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};

exports.list = async (req, res) => {
  const docs = await documentsService.listDocuments(req.query);
  res.json({ success: true, data: docs });
};

exports.getById = async (req, res) => {
  const doc = await documentsService.getDocumentById(req.params.id);
  if (!doc) return res.status(404).json({ success: false, message: "Not found" });
  res.json({ success: true, data: doc });
};

exports.remove = async (req, res) => {
  try {
    await documentsService.deleteDocument(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
};
