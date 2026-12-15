"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VitestProcessor = void 0;
const IO_1 = require("../utils/IO");
const Logger_1 = require("../utils/Logger");
const path = require("path");
const Constants_1 = require("../processor/Constants");
class VitestProcessor {
    constructor(mResults, mConfig, mProcessParms) {
        this.mResults = mResults;
        this.mConfig = mConfig;
        this.mProcessParms = mProcessParms;
    }
    static run(results, config, parms) {
        return new VitestProcessor(results, config, parms).generate();
    }
    getEvaluationResultStatus(status) {
        switch (status) {
            case "pass":
            case "passed":
                return "CORRECT";
            case "fail":
            case "failed":
                return "INCORRECT";
            default:
                return "INCORRECT";
        }
    }
    getErrorMessageFromFailureMessage(failureMessages) {
        let readableMessage = "";
        if (failureMessages && failureMessages.length > 0) {
            const errorMessage = failureMessages[0].split("\n")[0].trim();
            readableMessage = errorMessage.replace(/\x1B\[[0-9;]*m/g, "");
        }
        return readableMessage;
    }
    extractTestCaseId(title) {
        const match = title.match(/:::(.*?):::/);
        return match ? match[1] : title;
    }
    cleanTitle(title) {
        return title.replace(/:::[^:]*:::/g, "").trim();
    }
    getCollectionErrorMessage(file) {
        var _a, _b;
        const errors = (_b = (_a = file.result) === null || _a === void 0 ? void 0 : _a.errors) !== null && _b !== void 0 ? _b : [];
        if (errors.length > 0) {
            return errors.map((error) => {
                if (typeof error === "string") {
                    return error;
                }
                return error.message || String(error);
            }).join("\n");
        }
        return "Test file failed to collect or run";
    }
    getTestCasesFromTestFile(filePath, collectionErrorMessage) {
        if (!filePath || !IO_1.IO.existsSync(filePath)) {
            return [];
        }
        const testFileContent = IO_1.IO.readFileSync(filePath);
        const testResults = [];
        const errorMessages = collectionErrorMessage ? [collectionErrorMessage] : [];
        const pushParsedTests = (contentToBeRead, quotePattern, itPattern, testPattern) => {
            let remainingContent = contentToBeRead;
            do {
                const itTestDescription = remainingContent.match(itPattern);
                const testDescription = remainingContent.match(testPattern);
                let testId = "";
                let testDisplayText = "";
                let matchedDescription = null;
                if (testDescription) {
                    matchedDescription = testDescription[0];
                }
                else if (itTestDescription) {
                    matchedDescription = itTestDescription[0];
                }
                else {
                    break;
                }
                const titleParts = matchedDescription.split(":::");
                if (titleParts.length < 3) {
                    remainingContent = remainingContent.split(matchedDescription)[1];
                    continue;
                }
                testId = titleParts[1];
                testDisplayText = titleParts[2].replace(quotePattern, "");
                testResults.push({
                    test_case_id: testId,
                    evaluation_result: "INCORRECT",
                    title: testDisplayText,
                    errorMessages: errorMessages,
                });
                remainingContent = remainingContent.split(matchedDescription)[1];
            } while (remainingContent);
        };
        let describeTitleMatch = testFileContent.match(/(?<=describe\()\".*?\"/);
        if (describeTitleMatch && Array.isArray(describeTitleMatch)) {
            const contentToBeRead = testFileContent.split(/(?<=describe\()[\",\'].*?[\",\']/)[1];
            if (contentToBeRead) {
                pushParsedTests(contentToBeRead, /\"+$/, /(?<=it\()\".*?\"/, /(?<=test\()\".*?\"/);
            }
        }
        else {
            describeTitleMatch = testFileContent.match(/(?<=describe\()\'.*?\'/);
            if (describeTitleMatch) {
                const contentToBeRead = testFileContent.split(/(?<=describe\()[\",\'].*?[\",\']/)[1];
                if (contentToBeRead) {
                    pushParsedTests(contentToBeRead, /\'+$/, /(?<=it\()\'.*?\'/, /(?<=test\()\'.*?\'/);
                }
            }
        }
        return testResults;
    }
    generate() {
        if (this.mResults === null || this.mResults === undefined) {
            throw new Error("No test results input provided");
        }
        const resultsData = {
            test_case_results: [],
        };
        const getErrorMessages = (errors = []) => {
            return errors.map((error) => error.message);
        };
        if (this.mResults.files && this.mResults.files.length > 0) {
            for (const file of this.mResults.files) {
                this.processAllTasksInFile(file, resultsData, getErrorMessages);
            }
        }
        else if (this.mResults.testResults && this.mResults.testResults.length > 0) {
            const testResults = this.mResults.testResults.map((test) => {
                return {
                    test_case_id: this.extractTestCaseId(test.name),
                    evaluation_result: this.getEvaluationResultStatus(test.state),
                    title: this.cleanTitle(test.name),
                    errorMessages: (test.errors || []).map((err) => err.message) || [],
                };
            });
            resultsData.test_case_results = testResults;
        }
        else {
            console.log("No test results or files available to process");
        }
        this.generateReport(resultsData);
        return this.mResults;
    }
    processAllTasksInFile(file, resultsData, getErrorMessages) {
        const initialCount = resultsData.test_case_results.length;
        if (file.tasks && file.tasks.length > 0) {
            const processTask = (task) => {
                var _a, _b, _c, _d;
                if (task.type === "test") {
                    const testResult = {
                        test_case_id: this.extractTestCaseId(task.name),
                        evaluation_result: this.getEvaluationResultStatus((_b = (_a = task.result) === null || _a === void 0 ? void 0 : _a.state) !== null && _b !== void 0 ? _b : ""),
                        title: this.cleanTitle(task.name),
                        errorMessages: getErrorMessages((_d = (_c = task.result) === null || _c === void 0 ? void 0 : _c.errors) !== null && _d !== void 0 ? _d : []) || [],
                    };
                    resultsData.test_case_results.push(testResult);
                }
                if (task.tasks && task.tasks.length > 0) {
                    task.tasks.forEach((subTask) => processTask(subTask));
                }
            };
            file.tasks.forEach((task) => processTask(task));
        }
        const testsPushed = resultsData.test_case_results.length > initialCount;
        if (!testsPushed) {
            const filePath = file.filepath || file.name || file.file;
            const collectionErrorMessage = this.getCollectionErrorMessage(file);
            const fallbackResults = this.getTestCasesFromTestFile(filePath, collectionErrorMessage);
            fallbackResults.forEach((testResult) => {
                resultsData.test_case_results.push(testResult);
            });
        }
    }
    createBaseHtml(resultsJson) {
        const head = `<head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>ccbp test reporter</title>
      <link href="https://unpkg.com/tailwindcss@^1.0/dist/tailwind.min.css" rel="stylesheet">
      <link rel="preconnect" href="https://fonts.gstatic.com">
      <link href="https://fonts.googleapis.com/css2?family=Roboto&display=swap" rel="stylesheet">
      <script src="https://kit.fontawesome.com/522ee478c4.js" crossorigin="anonymous"></script>
      <script src="https://cdnjs.cloudflare.com/ajax/libs/alpinejs/2.3.0/alpine.js"></script>
      <script src="js/view.js"></script>
    </head>`;
        const body = `<body><div id="test-results">${this.e(resultsJson)}</div></body>`;
        return `<html lang="en">${head}${body}</html>`;
    }
    e(str) {
        return str.replace(/[&<>"']/g, (match) => {
            const escape = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#x27;",
            };
            return escape[match];
        });
    }
    generateReport(resultsData) {
        const resultDir = "./.results/";
        const resultHtml = "results.html";
        const resultJson = "results.json";
        IO_1.IO.mkdirsSync(resultDir);
        const jsDir = resultDir + Constants_1.Constants.JS_DIR;
        IO_1.IO.mkdirsSync(jsDir);
        IO_1.IO.writeFileSync(jsDir + Constants_1.Constants.JEST_STARE_JS, this.obtainJsRenderFile(Constants_1.Constants.JEST_STARE_JS));
        IO_1.IO.writeFileSync(resultDir + resultHtml, this.createBaseHtml(JSON.stringify(resultsData, null, 2)));
        IO_1.IO.writeFileSync(resultDir + resultJson, JSON.stringify(resultsData, null, 2));
        this.logger.info(`Report generated at ${resultDir}${resultHtml}`);
    }
    obtainJsRenderFile(name) {
        return IO_1.IO.readFileSync(path.resolve(__dirname + "/../render/" + name));
    }
    set logger(logger) {
        this.mLog = logger;
    }
    get logger() {
        if (this.mLog === null || this.mLog === undefined) {
            this.logger = new Logger_1.Logger();
        }
        return this.mLog;
    }
}
exports.VitestProcessor = VitestProcessor;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiVml0ZXN0UHJvY2Vzc29yLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL3ZpdGVzdFJlcG9ydGVyL1ZpdGVzdFByb2Nlc3Nvci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7QUFDQSxvQ0FBaUM7QUFDakMsNENBQXlDO0FBQ3pDLCtCQUF5QztBQUN6Qyw2QkFBNkI7QUFDN0Isc0RBQW1EO0FBR25ELE1BQWEsZUFBZTtJQUcxQixZQUNVLFFBQXFCLEVBQ3JCLE9BQWEsRUFDYixhQUFtQjtRQUZuQixhQUFRLEdBQVIsUUFBUSxDQUFhO1FBQ3JCLFlBQU8sR0FBUCxPQUFPLENBQU07UUFDYixrQkFBYSxHQUFiLGFBQWEsQ0FBTTtJQUMxQixDQUFDO0lBRUcsTUFBTSxDQUFDLEdBQUcsQ0FBQyxPQUFvQixFQUFFLE1BQVksRUFBRSxLQUFXO1FBQy9ELE9BQU8sSUFBSSxlQUFlLENBQUMsT0FBTyxFQUFFLE1BQU0sRUFBRSxLQUFLLENBQUMsQ0FBQyxRQUFRLEVBQUUsQ0FBQztJQUNoRSxDQUFDO0lBRUQseUJBQXlCLENBQUMsTUFBYztRQUN0QyxRQUFRLE1BQU0sRUFBRTtZQUNkLEtBQUssTUFBTSxDQUFDO1lBQ1osS0FBSyxRQUFRO2dCQUNYLE9BQU8sU0FBUyxDQUFDO1lBQ25CLEtBQUssTUFBTSxDQUFDO1lBQ1osS0FBSyxRQUFRO2dCQUNYLE9BQU8sV0FBVyxDQUFDO1lBQ3JCO2dCQUNFLE9BQU8sV0FBVyxDQUFDO1NBQ3RCO0lBQ0gsQ0FBQztJQUVPLGlDQUFpQyxDQUFDLGVBQXlCO1FBQ2pFLElBQUksZUFBZSxHQUFHLEVBQUUsQ0FBQztRQUN6QixJQUFJLGVBQWUsSUFBSSxlQUFlLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRTtZQUNqRCxNQUFNLFlBQVksR0FBRyxlQUFlLENBQUMsQ0FBQyxDQUFDLENBQUMsS0FBSyxDQUFDLElBQUksQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLElBQUksRUFBRSxDQUFDO1lBQzlELGVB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