"use strict";

const { firestore, storage } = require("../db");
const { FieldValue } = require("firebase-admin/firestore");

const addPathCounter = async (req, res) => {
  try {
    console.log("addPathCounter called — body:", req.body);

    // Support either { data: [...], appId: '...' } or bare array body with appId in req.body.appId
    const payload = req.body && req.body.data ? req.body.data : req.body;
    const appId =
      req.body && req.body.appId
        ? req.body.appId
        : req.query && req.query.appId
        ? req.query.appId
        : null;

    if (!appId) {
      console.warn("addPathCounter: missing appId");
      return res.status(400).json({ error: "Missing appId" });
    }

    if (!payload || (Array.isArray(payload) && payload.length === 0)) {
      console.warn("addPathCounter: no payload or empty payload");
      return res.status(400).json({ error: "No payload provided" });
    }

    if (!Array.isArray(payload)) {
      console.warn("addPathCounter: payload is not an array:", payload);
      return res.status(400).json({ error: "Expected payload to be an array" });
    }

    for (let i = 0; i < payload.length; i++) {
      const item = payload[i];
      if (!item || typeof item !== "object") continue;

      const caller = item.caller;
      const callee = item.callee;
      const callCount = Number(item.callCount) || 0;

      const check = await firestore
        .collection("Application")
        .doc(appId)
        .collection("Path Count")
        .where("caller", "==", caller)
        .where("callee", "==", callee)
        .get();

      if (check.docs.length === 0) {
        await firestore
          .collection("Application")
          .doc(appId)
          .collection("Path Count")
          .doc()
          .set({
            caller,
            callee,
            callCount,
          });
      } else {
        let newData;
        let newId;
        const docs = await firestore
          .collection("Application")
          .doc(appId)
          .collection("Path Count")
          .where("caller", "==", caller)
          .where("callee", "==", callee)
          .get();

        docs.forEach((doc) => {
          newData = doc.data();
          newData.callCount = (newData.callCount || 0) + callCount;
          newId = doc.id;
        });

        if (newId) {
          await firestore
            .collection("Application")
            .doc(appId)
            .collection("Path Count")
            .doc(newId)
            .set(newData);
        }
      }
    }

    return res.status(201).json({ ok: true });
  } catch (err) {
    console.error("addPathCounter error:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

const getAllPathCounters = async (req, res) => {
  try {
    console.log("getAllPathCounters called — body:", req.body);
    const appId =
      req.body && req.body.appId
        ? req.body.appId
        : req.query && req.query.appId
        ? req.query.appId
        : null;

    if (!appId) {
      return res.status(400).json({ error: "Missing appId" });
    }

    const snapshot = await firestore
      .collection("Application")
      .doc(appId)
      .collection("Path Count")
      .get();
    const pathCount = [];
    snapshot.forEach((doc) => pathCount.push(doc.data()));

    if (pathCount.length === 0) {
      return res.status(404).json({ error: "No records found" });
    } else {
      return res.status(200).json(pathCount);
    }
  } catch (err) {
    console.error("getAllPathCounters error:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

module.exports = {
  addPathCounter,
  getAllPathCounters,
};
