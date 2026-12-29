
const Therapist = require("../models/Therapist");

const RESERVED_SLUGS = [
    "login",
    "register",
    "dashboard",
    "api",
];

const generateSlug = async (name) => {
    let baseSlug = name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

    if (!baseSlug) {
        throw new Error("A valid name is required to generate a slug");
    }

    if (RESERVED_SLUGS.includes(baseSlug)) {
        baseSlug = `${baseSlug}-therapist`;
    }

    let slug = baseSlug;
    let counter = 2;

    while (await Therapist.exists({ slug })) {
        slug = `${baseSlug}-${counter}`;
        counter++;
    }

    return slug;
};

module.exports = generateSlug;
