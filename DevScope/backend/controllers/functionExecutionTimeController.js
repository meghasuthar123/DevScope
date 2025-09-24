"use strict";

const { firestore } = require("../db");
const fs = require("fs");
const path = require("path");

const addFunctionExecutionTime = async (req, res) => {
  try {
    const { data, appId } = req.body;
    const filePath = path.join(__dirname, `../uploads/${appId}-functions.json`);

    let existingData = {};

    // Load existing data if file exists
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf-8");
      existingData = JSON.parse(raw);
    }

    // Merge incoming data
    for (let i = 0; i < data.length; i++) {
      const funcName = data[i]["functionName"];
      const newCount = Number(data[i]["executionCount"]) || 0;
      const newTime = Number(data[i]["timeExecuted"]) || 0;

      if (existingData[funcName]) {
        existingData[funcName].executionCount += newCount;
        existingData[funcName].executionTime += newTime; // ✅ use executionTime consistently
      } else {
        existingData[funcName] = {
          executionCount: newCount,
          executionTime: newTime, // ✅ consistent key
        };
      }
    }

    // Save updated data
    fs.writeFileSync(filePath, JSON.stringify(existingData, null, 2));

    res.status(200).send("Function execution data saved successfully");
  } catch (error) {
    console.error("Error saving function execution data:", error);
    res.status(500).send("Failed to save function execution data");
  }
};

const getAllFunctionExecutionTimes = async (req, res) => {
  try {
    const { appId } = req.body;
    const filePath = path.join(__dirname, `../uploads/${appId}-functions.json`);
    console.log("getAllFunctionExecutionTimes called — body:", req.body);
    if (!fs.existsSync(filePath)) {
      // ✅ Return empty array instead of 404
      return res.status(200).json([]);
    }

    const rawData = fs.readFileSync(filePath, "utf-8");
    const functionObject = JSON.parse(rawData);

    // ✅ Convert object → array with consistent keys
    const functionArray = Object.keys(functionObject).map((fname) => ({
      functionName: fname,
      executionCount: Number(functionObject[fname].executionCount) || 0,
      executionTime: Number(functionObject[fname].executionTime) || 0,
    }));

    res.status(200).json(functionArray);
  } catch (error) {
    console.error("Error reading function data:", error);
    res.status(500).send("Failed to load function execution times");
  }
};

const getFunctionExecutionTime = async (req, res) => {
  try {
    const { appId, id, functionName } = req.body || {};
    if (!appId || (!id && !functionName)) {
      return res.status(400).send("Missing appId or functionName/id");
    }
    const fnId = id || functionName;

    // 1) Try to read from local uploads JSON (where addFunctionExecutionTime writes)
    const filePath = path.join(__dirname, `../uploads/${appId}-functions.json`);
    if (fs.existsSync(filePath)) {
      try {
        const raw = fs.readFileSync(filePath, "utf8");
        const json = JSON.parse(raw || "{}");
        if (Object.prototype.hasOwnProperty.call(json, fnId)) {
          const entry = json[fnId];
          // normalize response shape
          return res.status(200).json({
            functionName: fnId,
            executionCount: Number(entry.executionCount || 0),
            executionTime: Number(entry.executionTime || 0),
          });
        }
      } catch (fileErr) {
        console.error("Error reading local function file:", fileErr);
        // continue to Firestore fallback
      }
    }

    // 2) Fallback to Firestore (if you also store there)
    try {
      const fnRef = firestore
        .collection("Application")
        .doc(appId)
        .collection("Function")
        .doc(fnId);
      const doc = await fnRef.get();
      if (!doc.exists)
        return res.status(404).send("Function with the given ID not found");
      const data = doc.data() || {};
      return res.status(200).json({
        functionName: fnId,
        executionTimes: data.executionTimes || data.executionTime || [],
        executionCount: data.executionCount || 0,
        ...data,
      });
    } catch (dbErr) {
      console.error("Firestore lookup error:", dbErr);
      return res.status(500).send("Failed to lookup function");
    }
  } catch (err) {
    console.error("getFunctionExecutionTime error:", err);
    return res
      .status(500)
      .send(err.message || "Failed to fetch function execution data");
  }
};

module.exports = {
  addFunctionExecutionTime,
  getAllFunctionExecutionTimes,
  getFunctionExecutionTime,
};
