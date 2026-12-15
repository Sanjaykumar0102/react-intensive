import type { Reporter, File, Task } from 'vitest';
export declare class CCBPVitestReporter implements Reporter {
    private testResults;
    constructor(options?: any);
    onInit(): void;
    onFinished(files?: File[]): void;
    onTaskUpdate(task: Task): void;
    private mapTaskState;
    private updateTestCounts;
}
