### CodeCopy
A chrome browser extension to copy preformatted text.

Simply click the icon that appears in the lower left side of the code block when it is hovered over. The code from the block will be copied to your clipboard.

## Brave new tab

Run `npm run build:chromium`, open `brave://extensions`, enable Developer mode,
then choose **Load unpacked** and select `chromium-dist/`. This build adds the
van dashboard as the new tab page. Loading the repository folder itself still
works without changing the browser's new tab.

![Screenshot](https://github.com/JakeIwen/code-copy/blob/master/img/screencap.png)
