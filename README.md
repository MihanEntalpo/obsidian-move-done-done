# Move Done Down

Move Done Down is an Obsidian plugin that moves fully completed top-level Markdown task blocks down before the completed-task tail at the bottom of the current note.

The command is `Move completed top-level tasks down`.

## Development

```sh
npm install
npm test
npm run build
```

For manual testing, copy `main.js`, `manifest.json`, and `styles.css` into:

```text
.obsidian/plugins/move-done-down
```

The plugin rewrites the current Markdown editor content, so use Obsidian file history, Sync history, or Git for recovery.
# obsidian-move-done-done
