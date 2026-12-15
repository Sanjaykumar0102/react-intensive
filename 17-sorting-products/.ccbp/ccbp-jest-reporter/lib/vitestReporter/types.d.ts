import type { File } from "vitest";
export interface TestError {
    message: string;
    stack?: string;
}
export interface TestResult {
    id: string;
    name: string;
    state: "pass" | "fail" | "skip";
    errors: TestError[];
    duration: number;
    fullName?: string;
    suite?: string;
}
export interface TestResultObject {
    assertionResults: TestResult[];
    startTime: number;
    endTime: number;
    status: string;
    message: string;
    name: string;
}
export interface TestResults {
    testResults: any;
    numTotalTests: number;
    numPassedTests: number;
    numFailedTests: number;
    numPendingTests: number;
    startTime: number;
    endTime: number;
    files?: File[];
}
export interface ReporterOptions {
    outputFile?: string;
    outputDir?: string;
}
