module.exports = {
    moduleNameMapper: { "^@sage/backend$": "<rootDir>/src/sdk/index.ts" },

    transform: {
        "^.+\\.tsx?$": "ts-jest",
    },
    testRegex: "(/tests/)(.*?)(\\.tsx?|\\.jsx?)$",
    moduleFileExtensions: ["ts", "tsx", "js"]

};