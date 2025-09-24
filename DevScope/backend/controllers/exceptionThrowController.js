// controllers/exceptionThrowController.js
"use strict";

const { firestore } = require("../db"); // keep your existing db export
const { FieldValue } = require("firebase-admin/firestore");

const addFunctionException = async (req, res) => {
  try {
    const body = req.body || {};
    const appId = body.appId;
    if (!appId) return res.status(400).send("Missing appId");

    // Support either: body.data = [ { functionName, exceptionClass, timestamps } ... ]
    // or a single record: body.functionName, body.exceptionClass, body.timestamps
    let items = [];
    if (Array.isArray(body.data)) {
      items = body.data;
    } else if (body.data && typeof body.data === "object") {
      items = [body.data];
    } else if (body.functionName && body.exceptionClass) {
      // single-record payload
      items = [
        {
          functionName: body.functionName,
          exceptionClass: body.exceptionClass,
          timestamps: body.timestamps ?? [],
        },
      ];
    } else {
      return res
        .status(400)
        .send(
          "Missing data. Provide data array or functionName/exceptionClass."
        );
    }

    // Validate & normalize each item
    for (const item of items) {
      const fnName = item.functionName;
      const excClass = item.exceptionClass;
      let timestamps = item.timestamps ?? [];

      if (!fnName || !excClass) {
        // skip invalid items (or return 400)
        continue;
      }

      // Normalize timestamps to array of primitives
      if (!Array.isArray(timestamps)) {
        if (typeof timestamps === "string" && timestamps.trim().length > 0) {
          timestamps = [timestamps];
        } else if (typeof timestamps === "number") {
          timestamps = [timestamps];
        } else {
          timestamps = [];
        }
      }

      const docRef = firestore
        .collection("Application")
        .doc(appId)
        .collection("Function")
        .doc(fnName)
        .collection("Exception")
        .doc(excClass);

      const snap = await docRef.get();
      if (!snap.exists) {
        // create doc with timestamps array (even if empty)
        await docRef.set({ timestamps });
      } else if (timestamps.length > 0) {
        // update using arrayUnion with spread
        await docRef.update({
          timestamps: FieldValue.arrayUnion(...timestamps),
        });
      }
      // if timestamps empty and doc exists, nothing to do
    }

    return res.status(200).send("Record saved successfully");
  } catch (err) {
    console.error("addFunctionException error:", err);
    return res
      .status(500)
      .send(err.message || "Failed to save exception records");
  }
};

const getAllFunctionException = async (req, res) => {
  try {
    const body = req.body || {};
    const appId = body.appId;
    const functionId = body.functionId; // this is the function doc id (your original variable name)
    if (!appId || !functionId)
      return res.status(400).send("Missing appId or functionId");

    const exceptionArray = [];
    const coll = firestore
      .collection("Application")
      .doc(appId)
      .collection("Function")
      .doc(functionId)
      .collection("Exception");

    const data = await coll.get();
    data.forEach((doc) => {
      exceptionArray.push({
        functionId,
        exceptionClass: doc.id,
        timestamps: doc.data().timestamps ?? [],
      });
    });

    return res.status(200).json(exceptionArray);
  } catch (err) {
    console.error("getAllFunctionException error:", err);
    return res.status(500).send(err.message || "Failed to fetch exceptions");
  }
};

const getFunctionException = async (req, res) => {
  try {
    const body = req.body || {};
    const { appId, functionId, exceptionId } = body;
    if (!appId || !functionId || !exceptionId)
      return res.status(400).send("Missing appId/functionId/exceptionId");

    const doc = await firestore
      .collection("Application")
      .doc(appId)
      .collection("Function")
      .doc(functionId)
      .collection("Exception")
      .doc(exceptionId)
      .get();

    if (!doc.exists) return res.status(404).send("No record found");
    return res.status(200).json(doc.data());
  } catch (err) {
    console.error("getFunctionException error:", err);
    return res.status(500).send(err.message || "Failed to fetch exception");
  }
};

const getAllFunctionAllException = async (req, res) => {
  try {
    const body = req.body || {};
    const appId = body.appId;
    if (!appId) return res.status(400).send("Missing appId");

    const exceptionArray = [];
    const fnColl = firestore
      .collection("Application")
      .doc(appId)
      .collection("Function");

    const fnDocs = await fnColl.get();
    for (const fnDoc of fnDocs.docs) {
      const dataEx = await fnColl.doc(fnDoc.id).collection("Exception").get();
      dataEx.forEach((doc1) => {
        exceptionArray.push({
          functionId: fnDoc.id,
          exceptionClass: doc1.id,
          timestamps: doc1.data().timestamps ?? [],
        });
      });
    }

    return res.status(200).json(exceptionArray);
  } catch (err) {
    console.error("getAllFunctionAllException error:", err);
    return res.status(500).send(err.message || "Failed to fetch exceptions");
  }
};

module.exports = {
  addFunctionException,
  getAllFunctionException,
  getFunctionException,
  getAllFunctionAllException,
};
