// Usage: node compare-e2e.cjs <baseline-results.json> [after-results.json]
// Prints per-test outcome (status + first error line). With a second file, classifies regressions.
const fs = require('node:fs');

function collect(file) {
	const report = JSON.parse(fs.readFileSync(file, 'utf8'));
	const out = new Map();
	const walk = (suite, path) => {
		const here = suite.title ? [...path, suite.title] : path;
		for (const spec of suite.specs ?? []) {
			for (const test of spec.tests ?? []) {
				const key = [...here, spec.title].join(' › ');
				const results = test.results ?? [];
				const last = results[results.length - 1] ?? {};
				const err = (last.errors?.[0]?.message ?? last.error?.message ?? '')
					.replace(/\u001b\[[0-9;]*m/g, '')
					.split('\n')
					.filter(Boolean)
					.slice(0, 3)
					.join(' | ');
				const attachments = (last.attachments ?? []).filter((a) => a.path).map((a) => a.path);
				out.set(key, { status: test.status, file: spec.file, line: spec.line, err, attachments });
			}
		}
		for (const child of suite.suites ?? []) walk(child, here);
	};
	for (const suite of report.suites) walk(suite, []);
	return { stats: report.stats, tests: out };
}

const [a, b] = process.argv.slice(2);
const base = collect(a);
if (!b) {
	console.log(JSON.stringify(base.stats));
	for (const [k, v] of base.tests)
		if (v.status !== 'expected') console.log(`${v.status}\t${k}\t${v.file}:${v.line}\t${v.err}`);
	process.exit(0);
}
const after = collect(b);
const bad = (s) => s === 'unexpected';
const groups = { regression: [], preExisting: [], fixed: [], flaky: [], newTest: [] };
for (const [k, v] of after.tests) {
	const prev = base.tests.get(k);
	if (v.status === 'flaky') groups.flaky.push([k, v]);
	if (!prev) {
		if (bad(v.status)) groups.newTest.push([k, v]);
		continue;
	}
	if (bad(v.status) && !bad(prev.status)) groups.regression.push([k, v]);
	else if (bad(v.status) && bad(prev.status)) groups.preExisting.push([k, v]);
	else if (!bad(v.status) && bad(prev.status)) groups.fixed.push([k, v]);
}
console.log('baseline', JSON.stringify(base.stats));
console.log('after   ', JSON.stringify(after.stats));
for (const [name, list] of Object.entries(groups)) {
	console.log(`\n## ${name} (${list.length})`);
	for (const [k, v] of list) {
		console.log(`- ${k}  [${v.file}:${v.line}]\n    ${v.err}`);
		for (const p of v.attachments) console.log(`    ${p}`);
	}
}
