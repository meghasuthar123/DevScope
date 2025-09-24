const express = require("express");
const {
  getClientApplications,
  applicationRegister,
  applicationUploadFile,
  changeStatus,
} = require("../controllers/applicationController");

const router = express.Router();
const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../uploads"));
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage });

// Routes
router.post("/upload", upload.single("file"), applicationUploadFile);
router.post("/register", applicationRegister);
router.post("/get-client-app", getClientApplications);
router.post("/change-status", changeStatus);

// Export router directly
module.exports = router;
