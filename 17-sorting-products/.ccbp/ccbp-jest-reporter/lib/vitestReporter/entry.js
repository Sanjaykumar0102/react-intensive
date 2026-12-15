"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CCBPVitestReporter = void 0;
const VitestProcessor_1 = require("./VitestProcessor");
class CCBPVitestReporter {
    constructor(options = {}) {
        this.testResults = {
            testResults: [],
            numTotalTests: 0,
            numPassedTests: 0,
            numFailedTests: 0,
            numPendingTests: 0
        };
    }
    onInit() {
        this.testResults = {
            testResults: [],
            numTotalTests: 0,
            numPassedTests: 0,
            numFailedTests: 0,
            numPendingTests: 0
        };
    }
    onFinished(filesOrResult) {
        this.testResults.endTime = Date.now();
        // Handle both Vitest 1.x (array) and Vitest 2.x ({files, errors} object)
        const files = Array.isArray(filesOrResult)
            ? filesOrResult
            : (filesOrResult && filesOrResult.files ? filesOrResult.files : []);
        this.testResults.files = files;
        VitestProcessor_1.VitestProcessor.run(this.testResults);
    }
    onTaskUpdate(packs) {
        var _a, _b, _c, _d, _e, _f;
        // packs is TaskResultPack[] = [id, result, meta][]
        for (const pack of packs) {
            const [id, result] = pack;
            if (!result)
                continue;
            const task = result;
            if (task.type !== 'test')
                continue;
            const testResult = {
                id: id,
                name: task.name || id,
                state: this.mapTaskState((_a = task) === null || _a === void 0 ? void 0 : _a.state),
                errors: ((_b = task.errors) === null || _b === void 0 ? void 0 : _b.map(error => ({
                    message: error.message,
                    stack: error.stack
                }))) || [],
                duration: task.duration || 0,
                fullName: task.name,
                suite: null
            };
            this.testResults.testResults.push(testResult);
            this.updateTestCounts(testResult.state);
        }
    }
    mapTaskState(state) {
        switch (state) {
            case 'pass':
                return 'pass';
            case 'fail':
                return 'fail';
            case 'skip':
                return 'pending';
            default:
                return 'pending';
        }
    }
    updateTestCounts(state) {
        this.testResults.numTotalTests++;
        switch (state) {
            case 'pass':
                this.testResults.numPassedTests++;
                break;
            case 'fail':
                this.testResults.numFailedTests++;
                break;
            case 'pending':
                this.testResults.numPendingTests++;
                break;
        }
    }
}
exports.CCBPVitestReporter = CCBPVitestReporter;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZW50cnkuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvdml0ZXN0UmVwb3J0ZXIvZW50cnkudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7O0FBQ0EsdURBQW9EO0FBR3BELE1BQWEsa0JBQWtCO0lBRzdCLFlBQVksVUFBZSxFQUFFO1FBQzNCLElBQUksQ0FBQyxXQUFXLEdBQUc7WUFDakIsV0FBVyxFQUFFLEVBQUU7WUFDZixhQUFhLEVBQUUsQ0FBQztZQUNoQixjQUFjLEVBQUUsQ0FBQztZQUNqQixjQUFjLEVBQUUsQ0FBQztZQUNqQixlQUFlLEVBQUUsQ0FBQztTQUNuQixDQUFDO0lBQ0osQ0FBQztJQUVELE1BQU07UUFFSixJQUFJLENBQUMsV0FBVyxHQUFHO1lBQ2pCLFdBQVcsRUFBRSxFQUFFO1lBQ2YsYUFBYSxFQUFFLENBQUM7WUFDaEIsY0FBYyxFQUFFLENBQUM7WUFDakIsY0FBYyxFQUFFLENBQUM7WUFDakIsZUFBZSxFQUFFLENBQUM7U0FDbkIsQ0FBQztJQUNKLENBQUM7SUFFRCxVQUFVLENBQUMsS0FBYztRQUN2QixJQUFJLENBQUMsV0FBVyxDQUFDLE9BQU8sR0FBRyxJQUFJLENBQUMsR0FBRyxFQUFFLENBQUM7UUFDdEMsSUFBSSxDQUFDLFdBQVcsQ0FBQyxLQUFLLEdBQUcsS0FBSyxDQUFDO1FBQy9CLGlDQUFlLENBQUMsR0FBRyxDQUFDLElBQUksQ0FBQyxXQUFXLENBQUMsQ0FBQztJQUN4QyxDQUFDO0lBRUQsWUFBWSxDQUFDLElBQVU7O1FBQ3JCLElBQUksSUFBSSxDQUFDLElBQUksS0FBSyxNQUFNO1lBQUUsT0FBTztRQUVqQyxNQUFNLFVBQVUsR0FBZTtZQUM3QixFQUFFLEVBQUUsSUFBSSxDQUFDLEVBQUU7WUFDWCxJQUFJLEVBQUUsSUFBSSxDQUFDLElBQUk7WUFDZixLQUFLLEVBQUUsSUFBSSxDQUFDLFlBQVksQ0FBQyxNQUFBLElBQUksQ0FBQyxNQUFNLDBDQUFFLEtBQUssQ0FBQztZQUM1QyxNQUFNLEVBQUUsQ0FBQSxNQUFBLE1BQUEsSUFBSSxDQUFDLE1BQU0sMENBQUUsTUFBTSwwQ0FBRSxHQUFHLENBQUMsS0FBSyxDQUFDLEVBQUUsQ0FBQyxDQUFDO2dCQUN6QyxPQUFPLEVBQUUsS0FBSyxDQUFDLE9BQU87Z0JBQ3RCLEtBQUssRUFBRSxLQUFLLENBQUMsS0FBSzthQUNuQixDQUFDLENBQUMsS0FBSSxFQUFFO1lBQ1QsUUFBUSxFQUFFLENBQUEsTUFBQSxJQUFJLENBQUMsTUFBTSwwQ0FBRSxRQUFRLEtBQUksQ0FBQztZQUNwQyxRQUFRLEVBQUUsTUFBQSxJQUFJLENBQUMsTUFBTSwwQ0FBRSxJQUFJO1lBQzNCLEtBQUssRUFBRSxNQUFBLElBQUksQ0FBQyxLQUFLLDBDQUFFLElBQUk7U0FDeEIsQ0FBQztRQUVGLElBQUksQ0FBQyxXQUFXLENBQUMsV0FBVyxDQUFDLElBQUksQ0FBQyxVQUFVLENBQUMsQ0FBQztRQUM5QyxJQUFJLENBQUMsZ0JBQWdCLENBQUMsVUFBVSxDQUFDLEtBQUssQ0FBQyxDQUFDO0lBQzFDLENBQUM7SUFFTyxZQUFZLENBQUMsS0FBYTtRQUNoQyxRQUFRLEtBQUssRUFBRTtZQUNiLEtBQUssTUFBTTtnQkFDVCxPQUFPLE1BQU0sQ0FBQztZQUNoQixLQUFLLE1BQU07Z0JBQ1QsT0FBTyxNQUFNLENBQUM7WUFDaEIsS0FBSyxNQUFNO2dCQUNULE9BQU8sU0FBUyxDQUFDO1lBQ25CO2dCQUNFLE9BQU8sU0FBUyxDQUFDO1NBQ3BCO0lBQ0gsQ0FBQztJQUVPLGdCQUFnQixDQUFDLEtBQTBCO1FBQ2pELElBQUksQ0FBQyxXQUFXLENBQUMsYUFBYSxFQUFFLENBQUM7UUFDakMsUUFBUSxLQUFLLEVBQUU7WUFDYixLQUFLLE1BQU07Z0JBQ1QsSUFBSSxDQUFDLFdBQVcsQ0FBQyxjQUFjLEVBQUUsQ0FBQztnQkFDbEMsTUFBTTtZQUNSLEtBQUssTUFBTTtnQkFDVCxJQUFJLENBQUMsV0FBVyxDQUFDLGNBQWMsRUFBRSxDQUFDO2dCQUNsQyxNQUFNO1lBQ1IsS0FBSyxTQUFTO2dCQUNaLElBQUksQ0FBQyxXQUFXLENBQUMsZUFBZSxFQUFFLENBQUM7Z0JBQ25DLE1BQU07U0FDVDtJQUNILENBQUM7Q0FDRjtBQTdFRCxnREE2RUMifQ==