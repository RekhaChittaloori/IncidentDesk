
const express = require("express");
const Incident = require("../models/Incident");

const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware);

router.use((req, res, next) => {
    const userId = req.user && req.user.userId;

    if (typeof userId !== "string" || !/^[a-fA-F0-9]{24}$/.test(userId)) {
        return res.status(401).json({
            success: false,
            message: "Invalid authenticated user"
        });
    }

    next();
});

// Create a new incident
router.post("/", async (req, res) => {
    try {
        const { title, description, service, severity, assignedTo } = req.body;

        const incident = new Incident({
            createdBy: req.user.userId,
            title,
            description,
            service,
            severity,
            assignedTo
        });

        const savedIncident = await incident.save();

        res.status(201).json({
            success: true,
            message: "Incident created successfully",
            data: savedIncident
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});

// Get all incidents
router.get("/", async (req, res) => {
    try {
        const incidents = await Incident.find({ createdBy: req.user.userId }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: incidents.length,
            data: incidents
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Get one incident owned by the authenticated user
router.get("/:id", async (req, res) => {
    try {
        const incident = await Incident.findOne({
            _id: req.params.id,
            createdBy: req.user.userId
        });

        if (!incident) {
            return res.status(404).json({
                success: false,
                message: "Incident not found"
            });
        }

        res.status(200).json({
            success: true,
            data: incident
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});


// Update incident status
router.put("/:id/status", async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
    "Open",
    "Investigating",
    "In Progress",
    "Resolved",
    "Closed"
];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid incident status"
            });
        }

        const updatedIncident = await Incident.findOneAndUpdate(
            { _id: req.params.id, createdBy: req.user.userId },
            { status },
            { new: true, runValidators: true }
        );

        if (!updatedIncident) {
            return res.status(404).json({
                success: false,
                message: "Incident not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Incident status updated successfully",
            data: updatedIncident
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});


// Delete an incident
router.delete("/:id", async (req, res) => {
    try {
        const deletedIncident = await Incident.findOneAndDelete({
            _id: req.params.id,
            createdBy: req.user.userId
        });

        if (!deletedIncident) {
            return res.status(404).json({
                success: false,
                message: "Incident not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Incident deleted successfully",
            data: deletedIncident
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});


// Edit incident details
router.put("/:id", async (req, res) => {
    try {
        const { title, description, service, severity } = req.body;

        const updatedIncident = await Incident.findOneAndUpdate(
            { _id: req.params.id, createdBy: req.user.userId },
            {
                title,
                description,
                service,
                severity
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedIncident) {
            return res.status(404).json({
                success: false,
                message: "Incident not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Incident updated successfully",
            data: updatedIncident
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
