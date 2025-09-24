"use strict";

const fs = require("fs");
const path = require("path");
const Application = require("../models/application");
const { firestore, FieldValue } = require("../db");
const multer = require("multer");

// Your upload function
const applicationUploadFile = async (req, res) => {
  try {
    const clientId = req.body.clientId;
    const appId = req.body.appId;

    if (!req.file) {
      return res.status(400).send("No file uploaded");
    }

    const localFilePath = req.file.path;
    console.log("File saved at:", localFilePath);

    // write config.properties
    const mssg = "appId=" + appId;
    fs.writeFileSync(
      path.join(__dirname, "../config_data/config.properties"),
      mssg
    );

    // run your shell script
    const { exec } = require("child_process");
    await new Promise((resolve, reject) => {
      exec(
        `bash ${path.join(__dirname, "../aspect-weave.sh")}`,
        (err, stdout, stderr) => {
          if (err) return reject(err);
          console.log(stdout || stderr);
          resolve();
        }
      );
    });

    res
      .status(200)
      .json({ message: "Upload & processing done", file: req.file });
  } catch (error) {
    console.error(error);
    res.status(400).send(error.message);
  }
};

// Other controller functions (example)
const applicationRegister = async (req, res) => {
  try {
    const { clientId, appName, appStatus } = req.body;

    if (!clientId || !appName || !appStatus) {
      return res.status(400).send("Missing required fields");
    }

    const newAppRef = firestore.collection("applications").doc();
    await newAppRef.set({
      clientId,
      appName,
      appStatus,
    });

    res.send(newAppRef.id); // ✅ return appId as plain string
  } catch (error) {
    console.error("Error in applicationRegister:", error);
    res.status(500).send("Internal Server Error");
  }
};

const getClientApplications = async (req, res) => {
  try {
    const { clientId } = req.body;

    const snapshot = await firestore
      .collection("applications")
      .where("clientId", "==", clientId)
      .get();

    const apps = snapshot.docs.map((doc) => ({
      appId: doc.id,
      ...doc.data(),
    }));

    res.json(apps); // ✅ sends valid JSON
  } catch (error) {
    console.error("Error fetching apps:", error);
    res.status(500).json({ error: "Failed to fetch applications" });
  }
};

const changeStatus = async (req, res) => {
  res.send("status changed");
};

// **Export everything as an object**
module.exports = {
  applicationUploadFile,
  applicationRegister,
  getClientApplications,
  changeStatus,
};
