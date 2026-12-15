import { Logger } from "../utils/Logger";
import { TestResults } from "./types";
export declare class VitestProcessor {
    private mResults;
    private mConfig?;
    private mProcessParms?;
    private mLog;
    constructor(mResults: TestResults, mConfig?: any, mProcessParms?: any);
    static run(results: TestResults, config?: any, parms?: any): TestResults;
    getEvaluationResultStatus(status: string): "CORRECT" | "INCORRECT";
    private getErrorMessageFromFailureMessage;
    private extractTestCaseId;
    private cleanTitle;
    private generate;
    private processAllTasksInFile;
    private createBaseHtml;
    private e;
    private generateReport;
    private obtainJsRenderFile;
    set logger(logger: Logger);
    get logger(): Logger;
}
