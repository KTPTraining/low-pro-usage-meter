# low-pro-usage-meter

A Claude Code mod that shows your usage on one line under the message box in
the Claude Desktop app's Code tab:

`Context ■■■■■■■■■■ 23% | 5-hour ■■■■■■■■■■ 21% 2h 10m left | Weekly ■■■■■■■■■■ 3% 3d 6h left`

- Each square is about 10%. White is used and blue is what's left. Used squares
  turn amber at 80% and red at 95%.
- If you're on pace to hit a limit before it resets, the time left is replaced
  by an estimate such as "full in 40m".
- A pop-up warns you at 80% and 95% of a usage limit, and at 80% context.# low-pro-usage-meter

A Claude Code mod that shows your usage on one line under the message box in
the Claude Desktop app's Code tab:

`Context ■■■■■■■■■■ 23% | 5-hour ■■■■■■■■■■ 21% 2h 10m left | Weekly ■■■■■■■■■■ 3% 3d 6h left`

- Each square is about 10%. White is used and blue is what's left. Used squares
  turn amber at 80% and red at 95%.
- If you're on pace to hit a limit before it resets, the time left is replaced
  by an estimate such as "full in 40m".
- A pop-up warns you at 80% and 95% of a usage limit, and at 80% context.

It draws only in the desktop app. In a terminal session it shows nothing.

## Install

**Desktop app:** click **+** next to the prompt box, then **Plugins**, **Add
marketplace** with `KTPTraining/low-pro-usage-meter`, then **Add plugin**. Start a new
session to see the meters.

**Terminal session:**

```
/plugin install low-pro-usage-meter --marketplace KTPTraining/low-pro-usage-meter
```

If you also have `desktop-statusline` installed, turn one of them off, or both
will draw.

## Privacy

The mod reads the session's context and plan usage from Claude Code. It makes
no network calls, runs no other programs, and doesn't read your prompts,
responses or files.

## Credit

Based on [desktop-statusline](https://github.com/centminmod/claude-plugins/tree/master/plugins/desktop-statusline)
0.1.1 by George Liu. This is a separate version, modified by bigjonthedragon: it keeps only the
usage meters, moves them under the message box, and adds the pace estimate and
context warning. Please don't report problems with this version to George.

## License

MIT. See [LICENSE](LICENSE), which keeps the original copyright notice.

It draws only in the desktop app. In a terminal session it shows nothing.

## Install

**Desktop app:** click **+** next to the prompt box, then **Plugins**, **Add
marketplace** with `KTPTraining/low-pro-usage-meter`, then **Add plugin**. Start a new
session to see the meters.

**Terminal session:**

```
/plugin install low-pro-usage-meter --marketplace KTPTraining/low-pro-usage-meter
```

If you also have `desktop-statusline` installed, turn one of them off, or both
will draw.

## Privacy

The mod reads the session's context and plan usage from Claude Code. It makes
no network calls, runs no other programs, and doesn't read your prompts,
responses or files.

## Credit

Based on [desktop-statusline](https://github.com/centminmod/claude-plugins/tree/master/plugins/desktop-statusline)
0.1.1 by George Liu. This is a separate version, modified by bigjonthedragon: it keeps only the
usage meters, moves them under the message box, and adds the pace estimate and
context warning. Please don't report problems with this version to George.

## License

MIT. See [LICENSE](LICENSE), which keeps the original copyright notice.
