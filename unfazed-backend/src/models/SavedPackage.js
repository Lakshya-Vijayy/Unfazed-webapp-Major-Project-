const mongoose = require("mongoose");

const savedPackageSchema = new mongoose.Schema(
    {
        clientAccountId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ClientAccount",
            required: true,
        },
        packageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SessionPackage",
            required: true,
        },
        therapistId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Therapist",
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

// A client can save a particular package only once.
savedPackageSchema.index(
    { clientAccountId: 1, packageId: 1 },
    { unique: true }
);

module.exports = mongoose.model("SavedPackage", savedPackageSchema);