
const mongoose = require("mongoose");

const incidentSchema = new mongoose.Schema(
    {
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        title: {
            type: String,
            required: [true, "Incident title is required"],
            trim: true
        },

        description: {
            type: String,
            required: [true, "Incident description is required"],
            trim: true
        },

        service: {
            type: String,
            required: [true, "Service name is required"],
            trim: true
        },

        severity: {
            type: String,
            enum: ["Critical", "High", "Medium", "Low"],
            default: "Medium"
        },

        status: {
    type: String,
    enum: ["Open", "Investigating", "In Progress", "Resolved", "Closed"],
    default: "Open"
},

        assignedTo: {
            type: String,
            default: "Unassigned",
            trim: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Incident", incidentSchema);
