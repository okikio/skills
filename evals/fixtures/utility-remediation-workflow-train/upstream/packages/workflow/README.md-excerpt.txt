# `@okikio/workflow`

A workflow is a named sequence of jobs whose instruction results can be recorded and reused. Suppose preparing a photo
means reading its dimensions, creating a preview, and saving the preview's location. If the last step fails, starting
the whole sequence again can repeat work you already finished.

This package separates the sequence from the code that performs each job. An [activity](../activity/README.md) describes
one job; the workflow requests those jobs in order. A scheduler consults recorded results and sends new work to an
executor. An executor is the host that runs the supplied job implementation.

## Run a complete example

Save a photo title, then add its returned ID to an album. Running the same logical upload again should return that ID
without adding a second title or album entry. The two arrays at the end let you inspect whether either write repeated.

The explicit polyfill imports let this example run when the host lacks Temporal or disposal globals. An existing native
implementation is preserved.

```ts runnable
import '@okikio/duration/polyfill';
import '@okikio/dispose/polyfill';
import * as activity from '@okikio/activity';
import * as engine from '@okikio/activity/engine';
import * as local from '@okikio/activity/local';
import * as context from '@okikio/context';
import * as resource from '@okikio/resource';
import * as dispatch from '@okikio/workflow/dispatch';
import * as history from '@okikio/workflow/history';
import * as workflow from '@okikio/workflow';
import { z } from 'zod';

const TextSchema = z.string();
const Local = engine.define({ id: 'local' });
const Store = resource.define<{
	save(title: string): Promise<string>;
	addToAlbum(id: string): Promise<string>;
}>()({ id: 'photo.store', description: 'Save titles and append photo IDs to an album.' });
const titles: string[] = [];
const album: string[] = [];
const StoreLive = resource.implement(Store, {
	create: () => ({
		async save(title) {
			titles.push(title);
			return `asset-${titles.length}`;
		},
		async addToAlbum(id) {
			album.push(id);
			return id;
		},
	}),
});
const SaveTitle = activity.define({
	id: 'photo.save-title',
	version: '1',
	input: z.string().trim().min(1),
	result: TextSchema,
	placement: engine.require(Local),
	resources: [Store],
});
const AddToAlbum = activity.define({
	id: 'photo.add-to-album',
	version: '1',
	input: TextSchema,
	result: TextSchema,
	placement: engine.require(Local),
	resources: [Store],
});
const SaveTitleLive = activity.implement(SaveTitle, {
	async run(ctx) {
		return await (await ctx.get(Store)).save(ctx.input.toUpperCase());
	},
});
const AddToAlbumLive = activity.implement(AddToAlbum, {
	async run(ctx) {
		return await (await ctx.get(Store)).addToAlbum(ctx.input);
	},
});
const UploadPhoto = workflow.define({
	id: 'photo.upload',
	version: '1',
	input: TextSchema,
	result: TextSchema,
	activities: [SaveTitle, AddToAlbum],
});
const UploadPhotoLive = workflow.implement(UploadPhoto, function* (ctx) {
	const id = yield* activity.request(SaveTitle, ctx.input);
	return yield* activity.request(AddToAlbum, id);
});

await using parent = context.create({ id: 'photo-parent' });
await using stores = resource.create(resource.implementations(StoreLive), { ctx: parent, host: {} });
await using jobs = dispatch.memory();
await using records = history.memory();
await using scheduler = workflow.scheduler({
	activityDispatch: jobs,
	history: records,
});
await using executor = await workflow.executor({
	dispatch: jobs,
	engine: Local,
	hostId: 'photo-host',
	capacity: 1,
	provider: local.create({ engine: Local, implementations: [SaveTitleLive, AddToAlbumLive], resources: stores }),
});
for (const pass of ['first run', 'replay']) {
	await using run = await workflow.context({
		definition: UploadPhoto,
		runId: 'photo-upload-1',
		input: ' summer trip ',
		ctx: parent,
	});
	console.log(pass, await workflow.run({ ctx: run, implementation: UploadPhotoLive, scheduler }));
}
console.log('Saved titles:', titles.join(','));
console.log('Album entries:', album.join(','));
```

Expected output:

```text output
first run asset-1
replay asset-1
Saved titles: SUMMER TRIP
Album entries: asset-1
```

The first activity checks and saves the title, returning `asset-1`. The second appends that ID to the album. The final
two lines inspect the actual arrays used by the supplied store: one saved title and one album entry after two passes.
The scheduler records returned values; the activity implementations perform the writes.

The loop then repeats the same run identity, input and program while the same stores remain alive. The replay returns
the recorded instruction results, so neither write runs a second time. Change the title and give it a new `runId` to
start a different logical run. Reusing a run's identity with changed instruction data is a conflict, not a request to
silently replace its recorded work.

The example uses real activity implementations through `local.create()`. It does not simulate a remote computer, save
records to disk or prove that a remote write happens exactly once. The collection supplies the same lazy store to both
activities. The arrays are deliberately not idempotent: calling their methods again appends another entry. The demo
shows replay of accepted completions, not recovery from a crash between a write and recording its result. A production
store needs stable write keys or another duplicate-write policy for that gap.

## Save a photo, then add it to an album

An album upload has two writes: save the photo's title and add its returned ID to the album. Calling the same functions
again could create a second photo or album entry. The example above runs those two jobs, then runs the same workflow
again. Its recorded completions provide the answer without repeating either write.

`yield* activity.request(SaveTitle, input)` is the unfamiliar part. Read it as “ask for the SaveTitle job's result, then
continue.” It uses JavaScript's generator protocol: a request yields an instruction object; the scheduler supplies a
completion; the request returns the completion's value to the program. It is not an async function call hidden behind
