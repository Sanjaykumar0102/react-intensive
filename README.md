# React Intensive: Session Code

This repository has the starter code for every ReactJS session. During class, you will write code along with the instructor in **VS Code** using the folder of the current session.

You only need to **clone this repository once**. All 20 session folders come with it.

---

## Part 1: One-time setup (do this before Session 1)

### 1. Install the tools

| Tool | Download |
|------|----------|
| Git | https://git-scm.com/downloads |
| VS Code | https://code.visualstudio.com/ |
| Node.js | https://nodejs.org/ (the version noted in the `.nvmrc` file of any session folder; if unsure, install the LTS version) |

After installing, restart your computer if the commands below are not recognized.

Check that everything is installed. Open a terminal (Command Prompt, PowerShell or Terminal) and run:

```bash
git --version
node --version
npm --version
```

Each command should print a version number.

### 2. Clone the repository

1. Open a terminal and go to the folder where you want to keep the project, for example your Desktop:
   ```bash
   cd Desktop
   ```
2. Clone the repository:
   ```bash
   git clone https://github.com/Sanjaykumar0102/react-intensive.git
   ```
3. A folder named `react-intensive` is created. It contains all the session folders.

> Clone only once. Do not clone again for every session.

---

## Part 2: For every session

Follow these steps at the start of each class.

### Step 1: Open only the current session's folder in VS Code

1. Open VS Code.
2. Click **File > Open Folder**.
3. Go inside `react-intensive` and select the folder of today's session, for example `04-state-and-events`.
4. Click **Select Folder**.

> Open the **session folder**, not the whole `react-intensive` folder. Otherwise, commands will not work.

### Step 2: Open the terminal in VS Code

Click **Terminal > New Terminal**. Make sure the path shown in the terminal ends with today's session folder name.

### Step 3: Install the packages (first time in that session only)

```bash
npm install
```

Wait until it finishes. This can take a minute or two.

### Step 4: Start the project

```bash
npm run dev
```

The terminal shows a link, usually `http://localhost:5173`. Hold **Ctrl** (or **Cmd** on Mac) and click it, or copy it into your browser.

### Step 5: Code along with the instructor

Edit the files inside the `src` folder as shown in the class. The browser updates automatically when you save.

### Step 6: Stop the project

When class is over, click in the terminal and press **Ctrl + C**.

---

## Session 1 is different

`01-introduction-to-react-js` is plain HTML and CSS. There is no `npm install` or `npm run dev`.

Open the folder in VS Code, right-click `index.html`, and choose **Open with Live Server** (install the *Live Server* extension from the Extensions tab if you don't see it). You can also double-click `index.html` to open it in your browser.

---

## Session folders

| # | Folder | Topic |
|---|--------|-------|
| 01 | `01-introduction-to-react-js` | Introduction to ReactJS |
| 02 | `02-components-and-props` | Components and Props |
| 03 | `03-lists-and-keys` | List and Keys |
| 04 | `04-state-and-events` | State and Events |
| 05 | `05-conditional-rendering` | Conditional Rendering |
| 06 | `06-state-hook-part-2` | State Hook Part-2 |
| 07 | `07-effect-hook-and-rules-of-hooks` | Effect Hook and Rules of Hooks |
| 08 | `08-effect-hook-part-2` | Effect Hooks-2 |
| 09 | `09-making-api-calls-with-hooks` | Making API Call with Hooks |
| 10 | `10-scheduler-with-hooks` | Schedulers with Hooks |
| 11 | `11-react-under-the-hood` | React Under the Hood |
| 12 | `12-routing-using-react-router` | Routing using React Router |
| 13 | `13-routing-using-react-router-part-2` | Routing using React Router Part-2 |
| 14 | `14-authentication-and-authorization-part-1` | Authentication and Authorization |
| 15 | `15-authentication-and-authorization-part-2` | Authentication and Authorization Part-2 |
| 16 | `16-authentication-and-authorization-part-3` | Authentication and Authorization Part-3 |
| 17 | `17-sorting-products` | Sorting Products |
| 18 | `18-react-context-part-1` | React Context |
| 19 | `19-react-context-part-2` | React Context Part-2 |
| 20 | `20-react-context-part-3` | React Context Part-3 |

---

## Getting new updates (solutions or fixes)

If the instructor tells you that new code has been added (for example, solutions), open a terminal inside the `react-intensive` folder and run:

```bash
git pull
```

Your folders will be updated with the latest files.

If `git pull` shows an error about your local changes, see the troubleshooting section below.

---

## Troubleshooting

**`git` or `node` is not recognized**
Close and reopen the terminal. If it still fails, restart your computer or reinstall the tool.

**`npm install` shows an error or "package.json not found"**
You are in the wrong folder. Check that VS Code is opened on the session folder, not on `react-intensive`. The terminal path should end with the session name.

**The browser shows "This site can't be reached"**
`npm run dev` may have stopped. Run it again in the session folder and use the link it prints.

**"Port already in use"**
Another project is still running. Go to its terminal, press **Ctrl + C**, then run `npm run dev` again.

**`git pull` fails because of my changes**
Your edits conflict with the update. To keep your work, copy the changed file to another folder first. Then, inside `react-intensive`, run:

```bash
git restore .
git pull
```

This resets the code to the instructor's version.

**I made a mess in a session folder and want to start over**
Inside `react-intensive`, run:

```bash
git restore .
```

This resets all files to their original state.

**I can't use Git at all**
Open https://github.com/Sanjaykumar0102/react-intensive in your browser, click **Code > Download ZIP**, and unzip it. Use the session folders in the same way.