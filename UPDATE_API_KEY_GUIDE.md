# How to Update Your Gemini API Key

If you're getting "quota exceeded" errors even after getting a new API key, follow these steps:

## Step 1: Update Your API Key in `.env.local`

1. **Locate the `.env.local` file** in the `mini` folder (project root)
2. **Open it in a text editor**
3. **Replace the old API key** with your new API key:
   ```
   REACT_APP_GEMINI_API_KEY="YOUR_NEW_API_KEY_HERE"
   ```
   ⚠️ **Important**: Make sure to keep the quotes around the API key!

4. **Save the file**

## Step 2: Clear Quota State (Important!)

The app remembers when quota was exceeded. Even with a new API key, it might still think quota is exceeded. You have two options:

### Option A: Use the Reset Button (Easiest)
1. Start your app: `npm start`
2. Go to the "API Connection Test" section
3. Click the **"Reset Quota State"** button (red button)
4. Then click **"Test API Connection"** to verify

### Option B: Restart the App
1. **Stop the development server** (Ctrl+C in the terminal)
2. **Wait 5 seconds**
3. **Start it again**: `npm start`
4. The app will automatically detect the new API key and reset the quota state

## Step 3: Verify Your API Key

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Check that your API key is active and has quota available
3. Make sure you're using the correct project/billing account

## Step 4: Check the Console

1. Open your browser's Developer Tools (F12)
2. Go to the Console tab
3. Look for messages like:
   - `Environment check:` - Shows if the API key is loaded
   - `Using API key ending in: xxxx` - Shows which API key is being used
   - `API Response status: 200` - Success!
   - `API Response status: 429` - Quota exceeded
   - `API Response status: 400` - Invalid API key
   - `API Response status: 403` - Permission/billing issue

## Common Issues and Solutions

### Issue: "Quota exceeded" even with new key

**Solution:**
1. Make sure you've updated `.env.local` with the new key
2. Click "Reset Quota State" button in the app
3. Restart the development server
4. Check the console to see which API key is actually being used

### Issue: "API key not configured"

**Solution:**
1. Make sure `.env.local` file exists in the `mini` folder (not in `src` folder)
2. Make sure the file name is exactly `.env.local` (with the dot at the start)
3. Make sure the variable name is exactly `REACT_APP_GEMINI_API_KEY`
4. Restart the development server after creating/editing the file

### Issue: "Invalid API key"

**Solution:**
1. Check that your API key is correct (no extra spaces, correct format)
2. Make sure the API key is active in Google AI Studio
3. Check that you're using the right project/billing account
4. Verify the API key has the necessary permissions

### Issue: "API access forbidden" (403 error)

**Solution:**
1. Check your Google Cloud billing status
2. Make sure the API is enabled for your project
3. Verify your API key has the correct permissions
4. Check if there are any restrictions on your API key

## What Changed in the Latest Update?

1. **Switched to stable model**: Changed from `gemini-2.0-flash-exp` (experimental) to `gemini-1.5-flash` (stable)
2. **Automatic quota reset**: App automatically resets quota state when API key changes
3. **Better error detection**: Distinguishes between quota errors and other API errors
4. **Improved logging**: Better console messages to help debug issues
5. **Reset button**: Added a button to manually reset quota state

## Free Tier Limits

The Gemini API free tier typically allows:
- **15 requests per minute (RPM)**
- **1,500 requests per day (RPD)**

If you exceed these limits, you'll get a quota error. Wait for the quota to reset (usually daily) or upgrade to a paid plan.

## Still Having Issues?

1. Check the browser console for detailed error messages
2. Verify your API key at [Google AI Studio](https://aistudio.google.com/app/apikey)
3. Make sure you've restarted the development server after changing `.env.local`
4. Try the "Reset Quota State" button
5. Check that you're not hitting the free tier limits

## Need Help?

If you're still experiencing issues:
1. Check the console logs for specific error messages
2. Verify your API key is valid and active
3. Make sure you've followed all the steps above
4. Consider checking your Google Cloud billing and quota settings

