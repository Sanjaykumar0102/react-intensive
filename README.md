# React Intensive: Session Code

Hands-on code for every ReactJS session. Clone this repo once, then pull the latest code before each class.

## One-time setup

1. Install [Git](https://git-scm.com/downloads), [VS Code](https://code.visualstudio.com/) and [Node.js](https://nodejs.org/) (use the version in the `.nvmrc` file inside each session folder).
2. Clone the repo:
   ```bash
   git clone https://github.com/Sanjaykumar0102/react-intensive.git
   ```

## Before every session

1. Get the latest code:
   ```bash
   cd react-intensive
   git pull
   ```
2. In VS Code: **File > Open Folder** and select **only** that session's folder (for example `04-state-and-events`).
3. Open the terminal in VS Code and run:
   ```bash
   npm install
   npm run dev
   ```
   Session 01 is plain HTML/CSS. Just open `index.html`, no install needed.

## Sessions

| # | Folder | Topic |
|---|--------|-------|
| 01 | `01-introduction-to-react-js` | Introduction to ReactJS |
| 02 | `02-components-and-props` | Components and Props |
| 03 | `03-list-and-keys` | List and Keys |
| 04 | `04-state-and-events` | State and Events |
| 05 | `05-conditional-rendering` | Conditional Rendering |
| 06 | `06-state-hook-part-2` | State Hook Part-2 |
| 07 | `07-effect-hook-and-rules-of-hooks` | Effect Hook and Rules of Hooks |
| 08 | `08-effect-hooks-2` | Effect Hooks-2 |
| 09 | `09-making-api-call-with-hooks` | Making API Call with Hooks |
| 10 | `10-schedulers-with-hooks` | Schedulers with Hooks |
| 11 | `11-react-under-the-hood` | React Under the Hood |
| 12 | `12-routing-using-react-router` | Routing using React Router |
| 13 | `13-routing-using-react-router-part-2` | Routing using React Router Part-2 |
| 14 | `14-authentication-and-authorization` | Authentication and Authorization |
| 15 | `15-authentication-and-authorization-part-2` | Authentication and Authorization Part-2 |
| 16 | `16-authentication-and-authorization-part-3` | Authentication and Authorization Part-3 |
| 17 | `17-sorting-products` | Sorting Products |
| 18 | `18-react-context` | React Context |
| 19 | `19-react-context-part-2` | React Context Part-2 |
| 20 | `20-react-context-part-3` | React Context Part-3 |

## Troubleshooting

- **`git pull` shows a conflict:** you edited files that were updated. Copy your work to another folder, then run `git checkout .` and `git pull` again.
- **Port already in use:** stop the other running project (Ctrl + C in its terminal) and run `npm run dev` again.
- **Can't use Git:** download the repo as a ZIP from GitHub (**Code > Download ZIP**).