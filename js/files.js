const FS = {
  type: "folder",
  children: {
    "Photographs": {
      type: "folder",
      children: {
        "IMG_0412.JPG": { type: "image", src: "assets/images/photos/20160503_194407.jpg" },
        "IMG_0413.JPG": { type: "image", src: "assets/images/photos/20160503_194359.jpg" },
        "DSCF0087.JPG": { type: "image", src: "assets/images/photos/20160503_194407.jpg" },
        "DSCF0102.JPG": { type: "image", src: "assets/images/photos/20160503_194359.jpg" },
        "DSCF0099.JPG": { type: "image", locked: "denied" }
      }
    },
    "Videos": {
      type: "folder",
      children: {
        "MVI_0231.AVI": { type: "video", src: "assets/videos/clip_01.mp4" },
        "MOV00124.MPG": { type: "video", src: "assets/videos/clip_02.mp4" },
        "untitled.mpg": { type: "video", locked: "corrupted" }
      }
    },
    "Messages": {
      type: "folder",
      children: {
        "marta.log": {
          type: "message",
          chat: {
            me: "user",
            with: "marta",
            locked: false,
            messages: [
              { from: "them", text: "are you coming tonight?", time: "21:14" },
              { from: "me", text: "i'll try, not sure yet", time: "21:16", seen: "21:16" },
              { from: "them", text: "ok. let me know", time: "21:17" },
              { from: "me", text: "are you still there?", time: "23:52", seen: "23:58" },
              { from: "me", text: "hello?", time: "00:30", seen: "00:41" }
            ]
          }
        },
        "old_chat_2005.log": {
          type: "message",
          chat: {
            me: "user",
            with: "dario",
            locked: true,
            messages: [
              { from: "them", text: "did you get the file?", time: "16:02" },
              { from: "me", text: "yes, thanks", time: "16:05", seen: "16:05" }
            ]
          }
        }
      }
    },
    "Documents": {
      type: "folder",
      children: {
        "untitled.txt": {
          type: "text",
          text: "the september wind blows and the earth rises, dust in my hair.\na summer that takes everything away and leaves us with nothing, without any certainty.\ni keep starting this and not finishing it."
        },
        "letter_draft.txt": {
          type: "text",
          locked: "corrupted",
          partial: "PLACEHOLDER: the few lines of this file that open in stage 2.\n\n[...]"
        }
      }
    },
    "????": {
      type: "folder",
      children: {}
    },
    "backup.zip": { type: "archive", locked: "missing" }
  }
};

const TRASH = [
  {
    name: "IMG_0455.JPG",
    node: { type: "image", src: "assets/images/photos/20160503_194359.jpg" },
    restoreTo: ["Photographs"]
  },
  { name: "untitled folder", node: {} },
  { name: "????", node: {} }
];