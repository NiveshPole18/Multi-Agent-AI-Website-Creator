# Download & Extract Guide

## Understanding What You Downloaded

When you clicked "Download" in v0 and got **ONE FILE**, that's correct! That one file is a **ZIP archive** that contains the entire project.

### What is a ZIP File?

A ZIP file is like a compressed folder. It contains many files squeezed into one smaller package. Think of it like:
- A ZIP file = A shipping container
- The files inside = All the contents packed inside that container

### Why One File?

v0 automatically packages your entire project (100+ files) into a single ZIP file for easy download.

## How to Extract (Unzip)

### Windows 10/11

**Method 1: Built-in Extraction**
1. Right-click the ZIP file
2. Select **"Extract All..."**
3. Choose where to extract
4. Click **"Extract"**

**Method 2: Drag & Drop**
1. Open File Explorer
2. Double-click the ZIP file (it opens like a folder)
3. Drag all files to a new location

**Method 3: 7-Zip (if installed)**
1. Right-click the ZIP file
2. Select **"7-Zip" → "Extract Here"**

### Mac

**Method 1: Double-Click (Easiest)**
1. Double-click the ZIP file in Finder
2. It automatically extracts to the same folder

**Method 2: Terminal**
```bash
unzip ~/Downloads/intuitive.zip -d ~/Downloads/intuitive
```

### Linux

**Terminal:**
```bash
unzip ~/Downloads/intuitive.zip
cd intuitive
```

## What You'll See After Extraction

After extracting, you should see a folder like this:

```
intuitive/
├── 📁 app/
│   ├── page.tsx
│   ├── layout.tsx
│   └── globals.css
├── 📁 components/
├── 📁 lib/
├── 📁 public/
├── 📁 prisma/
├── 📁 scripts/
├── 📄 .env.example
├── 📄 package.json
├── 📄 tsconfig.json
├── 📄 README.md
├── 📄 SETUP_INSTRUCTIONS.md
└── (more files...)
```

## Verification Checklist

After extraction, verify you have:

- ✓ `package.json` - Project dependencies
- ✓ `app/` folder - React pages
- ✓ `lib/` folder - Utilities
- ✓ `components/` folder - React components
- ✓ `.env.example` - Environment template
- ✓ `README.md` - Documentation
- ✓ `SETUP_INSTRUCTIONS.md` - Setup guide

**If you see these files, extraction was successful!**

## If Extraction Fails

### Error: "The archive is corrupted"

**Solution:**
1. Delete the ZIP file
2. Re-download from v0
3. Try extracting again

### Error: "Can't create file - Permission denied"

**Solution:**
1. Right-click the ZIP file
2. Select **Properties** → **Advanced**
3. Check **"Unblock"**
4. Click **Apply** → **OK**
5. Try extracting again

### Error: "Path too long" (Windows)

**Solution:**
1. Move ZIP file to root: `C:\projects\` instead of `C:\Users\Name\Documents\Projects\Subfolder\...`
2. Extract from there

## Next Steps

Once you've extracted:

1. **Open Terminal/Command Prompt**
2. **Navigate to project folder**
3. **Follow SETUP_INSTRUCTIONS.md**

```bash
# Example for Mac/Linux:
cd ~/Downloads/intuitive

# Example for Windows:
cd C:\Users\YourName\Downloads\intuitive

# Then follow the instructions
cat SETUP_INSTRUCTIONS.md
```

## Quick Start After Extraction

```bash
# 1. Navigate to project
cd /path/to/intuitive

# 2. Install dependencies
npm install

# 3. Create .env.local from .env.example
cp .env.example .env.local

# 4. Start development server
npm run dev

# 5. Open browser to http://localhost:3000
```

## Common Questions

### Q: Why did I get one file instead of 100+ files?

**A:** That's normal! It's compressed into one ZIP. Extract it to get all files.

### Q: Can I delete the ZIP after extracting?

**A:** Yes, you can delete it after you have the extracted folder.

### Q: Where should I extract to?

**A:** Anywhere you want! Popular locations:
- Windows: `C:\projects\` or `Documents\`
- Mac/Linux: `~/projects/` or `~/Desktop/`

### Q: Do I need special software to extract?

**A:** No! Windows and Mac have built-in extraction. Linux users can use `unzip` command.

### Q: The extracted folder is empty!

**A:** This shouldn't happen. Try:
1. Delete both ZIP and extracted folder
2. Re-download from v0
3. Try extracting again to a simpler path

### Q: I can't find the downloaded file

**A:** Check:
1. Downloads folder: `C:\Users\Name\Downloads\` (Windows) or `~/Downloads` (Mac)
2. Check your browser's download location
3. Search for `*.zip` files on your computer

## Still Having Issues?

1. Try extracting to a different location
2. Try a different extraction tool (7-Zip, WinRAR)
3. Try re-downloading from v0
4. Check that your disk has enough free space

## Ready to Install?

Once extracted successfully, follow **SETUP_INSTRUCTIONS.md** in the extracted folder. That guide will walk you through:
- Installing Node.js
- Installing dependencies
- Setting up database
- Running the development server

Good luck! 🚀
