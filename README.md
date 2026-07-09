# InstaCarousel AI Studio - Local Automation Setup Guide

A premium automated Instagram Carousel generator built with **React/Vite (Frontend)** and **n8n (Workflow Automation)** running locally via **Docker**. 

This system uses **ChatGPT (GPT-4o)** to write scripts, **DALL-E 3** to generate corresponding faceless storyboard images, and uploads the results directly to **Google Drive** while recording a index in **Google Sheets**.

---

## Prerequisites

Before starting, ensure you have:
1. **Docker Desktop** installed on your Windows machine.
2. **Node.js** (v18 or higher) for the React frontend dev server.
3. An **OpenAI API Key** with active usage credits.
4. A **Google Cloud Project** with Google Drive & Google Sheets APIs enabled.

---

## Step 1: Run n8n with Docker Compose

1. Open a terminal (PowerShell or Git Bash) in this project folder: `c:\laragon\www\image-generator-n8n`.
2. Start the local n8n container in the background:
   ```bash
   docker compose up -d
   ```
3. Open your browser and go to: **`http://localhost:5678`**
4. Set up your admin account for n8n.

---

## Step 2: Run the React Web Frontend

1. In your terminal, navigate to the `frontend` subdirectory:
   ```bash
   cd frontend
   ```
2. Start the local React development server:
   ```bash
   npm run dev
   ```
3. Open your browser and navigate to: **`http://localhost:5173`**
4. *(Optional)* Turn on **Demo Mode** under "n8n Endpoint Settings" in the frontend to test the high-fidelity UI layout and preview functionality instantly without calling n8n!

---

## Step 3: Import the n8n Workflow

1. Inside the n8n dashboard (`http://localhost:5678`), click on **Workflows** -> **Add workflow** (top right).
2. Click the three dots (menu) in the top-right corner of the editor, then select **Import from File**.
3. Choose the **`workflow.json`** file from the root directory of this project (`c:\laragon\www\image-generator-n8n\workflow.json`).
4. Click **Save** to save the workflow.

---

## Step 4: Configure Credentials in n8n

For the workflow to run, you need to connect your API credentials in n8n:

### 1. OpenAI Node & API Key Configuration
1. Double-click the **Call OpenAI API** node (which is an HTTP Request node):
   - In the **Headers** section, find the **Authorization** header.
   - Replace the value `Bearer YOUR_OPENAI_API_KEY` with your actual OpenAI API Key (keep the `Bearer ` prefix, e.g., `Bearer sk-proj-xxxxx`).
2. Double-click the **Generate an image** node:
   - Select your OpenAI credentials under the **Credential for OpenAI API** field (or click **Create New Credential** to add your API Key).

### 2. Google Sheets & Google Drive Nodes
Because n8n runs locally on your PC, you can connect to Google using either:

#### Option A: Google Service Account (Recommended for local dev)
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a project, enable the **Google Drive API** and **Google Sheets API**.
3. Go to **IAM & Admin** -> **Service Accounts** and create a Service Account.
4. Go to the service account's **Keys** tab, click **Add Key** -> **Create new key** (JSON format) and download the file.
5. In n8n, when configuring the Google Sheets or Google Drive nodes, choose **Service Account** as the authentication method and upload/paste your JSON key.
6. **Important:** Share your Google Drive parent folder where you want folders created with your Service Account's email address (e.g., `your-service-account@your-project.iam.gserviceaccount.com`) giving it **Editor** permissions.

#### Option B: Google OAuth2 (OAuth Client ID)
1. In Google Cloud Console, configure your **OAuth Consent Screen** (Internal/Testing).
2. Go to **Credentials**, click **Create Credentials** -> **OAuth Client ID**.
3. Select Application type: **Web Application**.
4. Add the Authorized Redirect URI shown in n8n (e.g., `http://localhost:5678/rest/oauth2-credential/callback`).
5. Copy the Client ID and Client Secret and paste them into n8n's Google Sheets / Google Drive credential setup, then click **Connect** to authorize.

---

## Step 5: Test the End-to-End Workflow

1. In n8n, make sure the workflow is saved and active.
2. Go to the Web App (`http://localhost:5173`).
3. Turn off **Demo Mode** in the settings.
4. Input a topic (e.g., *"3 Rahasia Menghindari Burnout saat WFH"*), select your visual options, and click **Generate Carousel**.
5. Watch the real-time loading step, and preview your beautiful slides and images directly in the browser!
6. Click the **Drive Folder** button at the top to access your generated high-res PNG images and Google Sheet index.

---

## 🧪 Test Prompt Mode (NEW)

A simplified workflow for quickly testing prompts without the AI enhancer or Google Drive upload.

### Setup
1. Import **`workflow-test-prompt.json`** into n8n (same steps as Step 3).
2. In the **Generate Image** node, replace `YOUR_OPENAI_API_KEY` with your actual API key.
3. Save and activate the workflow.

### How It Works
```
Webhook (POST /test-prompt) → Generate Image (gpt-image-2) → Respond with result
```

Only 4 nodes — no o3-mini prompt enhancement, no Google Drive upload. Your prompt goes directly to gpt-image-2.

### Usage
1. On the frontend, click the **⚡ Test Prompt Mode** button in the header.
2. Type your image prompt directly.
3. Select image size (1:1, 3:2, 2:3) and quality (auto/low/medium/high).
4. Click **Generate Image**.
5. View, download, or fullscreen the result.

The page also keeps a **Prompt History** (stored in localStorage) so you can quickly reuse previous prompts.

---

## 🎨 Carousel Studio Mode (NEW)

A full workflow that automates your ChatGPT carousel prompt generation pipeline: upload 3 source files → AI generates 3 variant prompts → select, edit, and generate images → upload to Google Drive.

### Setup
1. Import **`workflow-carousel-studio.json`** into n8n (same steps as Step 3).
2. In the **Call GPT-4o** node, replace `YOUR_OPENAI_API_KEY` with your actual API key.
3. In the **Call gpt-image-2** node, replace `YOUR_OPENAI_API_KEY` with your actual API key.
4. In the **Upload to Drive** node, configure your Google Drive credentials and folder ID.
5. Save and activate the workflow.

### How It Works
```
Webhook (POST /carousel-studio)
  ├─ action: generate-prompts → GPT-4o (with instruction.md) → Parse 3 Variants → Respond
  └─ action: generate-image → gpt-image-2 (n=2, low quality) → Upload to Drive → Respond
```

The workflow uses `instruction.md` as the system prompt for GPT-4o, which synthesizes your 3 source documents into 3 distinct creative directions: **Safe**, **High Engagement**, and **Creative**.

### Usage
1. On the frontend, click the **🎨 Carousel Studio** button in the header.
2. Upload your 3 source files: `README.md`, `carousel.md`, and `design-brief.md`.
3. Click **Generate 3 Varian Prompt** — AI will process all files and return 3 prompt variants.
4. Review, select, and optionally edit your preferred prompt.
5. Configure image settings (size, quality, count) and click **Generate**.
6. View your generated images, download them, or access them via Google Drive links.

### Defaults
- **Image count**: 2 images per generation
- **Quality**: Low (for fast iteration; switchable to medium/high/auto)
- **Model**: GPT-4o for prompt generation, gpt-image-2 for image generation
