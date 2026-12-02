import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const CATEGORIES_DIR = join(process.cwd(), 'src/app/features/component-showcase/categories');

/** IDs the category page renders. Commented-out registry entries are excluded. */
function renderedIds(category: string): Set<string> {
	const source = [`${category}.registry.ts`, `${category}.page.ts`]
		.map((file) => join(CATEGORIES_DIR, category, file))
		.filter((file) => existsSync(file))
		.map((file) => readFileSync(file, 'utf8'))
		.join('\n');
	return new Set(Array.from(source.matchAll(/^\s*id:\s*['"]([^'"]+)['"]/gm), (match) => match[1]));
}

const manifest = JSON.parse(readFileSync(join(process.cwd(), 'public/registry/manifest.json'), 'utf8')) as {
	latest: string;
	releases: { version: string; components: string[] }[];
};
const latestRelease = manifest.releases.find((release) => release.version === manifest.latest);
if (!latestRelease?.components.length) throw new Error('The latest registry release must contain component IDs.');

/** Registry IDs for a category that its page actually renders. */
function getIds(prefix: string): string[] {
	const rendered = renderedIds(prefix);
	const ids = latestRelease!.components.filter((id) => id.startsWith(`${prefix}-`) && rendered.has(id)).sort();
	if (!ids.length) throw new Error(`No rendered registry IDs found for "${prefix}".`);
	return ids;
}

export const COMPONENT_IDS = {
	accordion: getIds('accordion'),
	alert: getIds('alert'),
	avatar: getIds('avatar'),
	badge: getIds('badge'),
	banner: getIds('banner'),
	breadcrumb: getIds('breadcrumb'),
	button: getIds('button'),
	calendar: getIds('calendar'),
	card: getIds('card'),
	checkbox: getIds('checkbox'),
	'color-picker': getIds('color-picker'),
	dialog: getIds('dialog'),
	dropdown: getIds('dropdown'),
	'event-calendar': getIds('event-calendar'),
	'file-upload': getIds('file-upload'),
	'image-cropper': getIds('image-cropper'),
	input: getIds('input'),
	notification: getIds('notification'),
	pagination: getIds('pagination'),
	popover: getIds('popover'),
	radio: getIds('radio'),
	select: getIds('select'),
	sidebar: getIds('sidebar'),
	slider: getIds('slider'),
	switch: getIds('switch'),
	tabs: getIds('tabs'),
};
