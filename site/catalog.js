// Open index.html to preview, or editor/index.html to edit.
// Keep the catalog as one JSON object so the editor can check for concurrent changes.
const portfolio = {
  "name": "Alice Smithhhhh",
  "photo": "profile-photo",
  "logo": "site-logo",
  "role": "Art and Music",
  "location": "New York, United States",
  "about": "I draw characters, fill sketchbooks, and make music in between.",
  "resume": "test-resume",
  "email": "alice.tsmith@gmail.com",
  "phone": "",
  "linkedin": "",
  "github": "",
  "facebook": "",
  "instagram": "",
  "tiktok": "",
  "x": "",
  "pages": [
    {
      "id": "home",
      "title": "Home",
      "sectionTitle": "Welcome",
      "icon": "icon-home",
      "inHeader": true,
      "description": "I’m an art student and musician. Here you’ll find my sketchbook pages, digital illustrations, and music. You can play a recording while you browse the gallery.",
      "categories": {},
      "items": []
    },
    {
      "id": "artwork",
      "title": "Artwork",
      "icon": "icon-artwork",
      "showOnHome": true,
      "cover": "after-class",
      "inHeader": true,
      "description": "My sketches and digital illustrations range from close-up portraits to crowded classrooms. I like seeing how much a glance or a gesture can say.",
      "categories": {
        "digital": {
          "title": "Digital",
          "description": ""
        },
        "sketch": {
          "title": "Sketches",
          "description": ""
        }
      },
      "items": [
        {
          "id": "after-class",
          "category": "digital"
        },
        {
          "id": "portrait-study",
          "category": "sketch"
        },
        {
          "id": "reach",
          "category": "digital"
        },
        {
          "id": "precipitation",
          "category": "digital"
        },
        {
          "id": "homeroom",
          "category": "digital"
        },
        {
          "id": "vampire",
          "category": "sketch"
        },
        {
          "id": "interface",
          "category": "digital"
        },
        {
          "id": "in-bloom",
          "category": "sketch"
        },
        {
          "id": "violet",
          "category": "digital"
        },
        {
          "id": "lantern",
          "category": "digital"
        },
        {
          "id": "fragment",
          "category": "sketch"
        },
        {
          "id": "daddy-long-legs",
          "category": "digital"
        },
        {
          "id": "glasses",
          "category": "sketch"
        }
      ]
    },
    {
      "id": "music",
      "title": "Music",
      "icon": "icon-music",
      "showOnHome": true,
      "cover": "violet",
      "inHeader": true,
      "description": "These short recordings move from soft vocals over piano to bright, rhythmic instrumentals.",
      "categories": {},
      "items": [
        {
          "id": "track-01"
        },
        {
          "id": "track-02"
        },
        {
          "id": "track-03"
        },
        {
          "id": "track-04"
        },
        {
          "id": "track-05"
        },
        {
          "id": "track-06"
        }
      ]
    }
  ],
  "media": [
    {
      "id": "after-class",
      "title": "After Class",
      "alt": "Golden light from tall windows falls across students and desks in a classroom.",
      "type": "image",
      "path": "assets/uploaded/images/after-class.webp",
      "medium": "Digital illustration",
      "fileModifiedAt": "2026-12-29T00:17:30.076Z"
    },
    {
      "id": "portrait-study",
      "title": "Portrait Study",
      "alt": "A face framed by wisps of hair swept up into a loose bun.",
      "type": "image",
      "path": "assets/uploaded/images/portrait-study.webp",
      "medium": "Sketch on paper",
      "fileModifiedAt": "2026-12-29T00:17:33.151Z"
    },
    {
      "id": "reach",
      "title": "Reach",
      "alt": "A red-haired character reaches toward the viewer between glowing turquoise lines.",
      "type": "image",
      "path": "assets/uploaded/images/reach.webp",
      "medium": "Digital illustration",
      "fileModifiedAt": "2026-12-29T00:17:33.799Z"
    },
    {
      "id": "precipitation",
      "title": "Precipitation",
      "alt": "A character in a green top and denim shorts beside a faceted green pendant.",
      "type": "image",
      "path": "assets/uploaded/images/precipitation.webp",
      "medium": "Digital illustration",
      "fileModifiedAt": "2026-12-29T00:17:33.476Z"
    },
    {
      "id": "homeroom",
      "title": "Homeroom",
      "alt": "Tiny cartoon students read, chat and doze at rows of desks.",
      "type": "image",
      "path": "assets/uploaded/images/homeroom.webp",
      "medium": "Digital illustration",
      "fileModifiedAt": "2026-12-29T00:17:31.621Z"
    },
    {
      "id": "vampire",
      "title": "Vampire",
      "alt": "A tearful vampire with flowing hair holds a hand to her chest.",
      "type": "image",
      "path": "assets/uploaded/images/vampire.webp",
      "medium": "Sketch on paper",
      "fileModifiedAt": "2026-12-29T00:17:34.258Z"
    },
    {
      "id": "interface",
      "title": "Interface",
      "alt": "Front and side views of a dark-haired character with cables at the back of the head.",
      "type": "image",
      "path": "assets/uploaded/images/interface.webp",
      "medium": "Digital illustration",
      "fileModifiedAt": "2026-12-29T00:17:32.338Z"
    },
    {
      "id": "in-bloom",
      "title": "In Bloom",
      "alt": "A pencil portrait surrounded by flowers, with a dark rectangle behind the face.",
      "type": "image",
      "path": "assets/uploaded/images/in-bloom.webp",
      "medium": "Sketch on paper",
      "fileModifiedAt": "2026-12-29T00:17:32.064Z"
    },
    {
      "id": "violet",
      "title": "Violet",
      "alt": "A purple-haired character with contrasting cheek symbols against concentric circles.",
      "type": "image",
      "path": "assets/uploaded/images/violet.webp",
      "medium": "Digital illustration",
      "fileModifiedAt": "2026-12-29T00:17:34.725Z"
    },
    {
      "id": "lantern",
      "title": "Lantern Light",
      "alt": "Two poses of a red-haired figure surrounded by clouds of stippled ink.",
      "type": "image",
      "path": "assets/uploaded/images/lantern.webp",
      "medium": "Digital illustration",
      "fileModifiedAt": "2026-12-29T00:17:32.771Z"
    },
    {
      "id": "fragment",
      "title": "Fragments",
      "alt": "A figure in a torn shirt with a separate outstretched hand drawn above.",
      "type": "image",
      "path": "assets/uploaded/images/fragment.webp",
      "medium": "Sketch on paper",
      "fileModifiedAt": "2026-12-29T00:17:30.845Z"
    },
    {
      "id": "daddy-long-legs",
      "title": "Daddy Long Legs",
      "alt": "Small illustrated characters surround the hand-lettered title Daddy Long Legs.",
      "type": "image",
      "path": "assets/uploaded/images/daddy-long-legs.webp",
      "medium": "Digital illustration",
      "fileModifiedAt": "2026-12-29T00:17:30.406Z"
    },
    {
      "id": "glasses",
      "title": "Behind the Glasses",
      "alt": "A surprised character with round glasses and a long ponytail.",
      "type": "image",
      "path": "assets/uploaded/images/glasses.webp",
      "medium": "Sketch on paper",
      "fileModifiedAt": "2026-12-29T00:17:31.228Z"
    },
    {
      "title": "Track 01",
      "id": "track-01",
      "type": "audio",
      "path": "assets/uploaded/audio/track-01.mp3",
      "fileModifiedAt": "2026-12-29T00:13:08.528Z"
    },
    {
      "title": "Track 02",
      "id": "track-02",
      "type": "audio",
      "path": "assets/uploaded/audio/track-02.mp3",
      "fileModifiedAt": "2026-12-29T00:13:08.535Z"
    },
    {
      "title": "Track 03",
      "id": "track-03",
      "type": "audio",
      "path": "assets/uploaded/audio/track-03.mp3",
      "fileModifiedAt": "2026-12-29T00:13:08.570Z"
    },
    {
      "title": "Track 04",
      "id": "track-04",
      "type": "audio",
      "path": "assets/uploaded/audio/track-04.mp3",
      "fileModifiedAt": "2026-12-29T00:13:08.548Z"
    },
    {
      "title": "Track 05",
      "id": "track-05",
      "type": "audio",
      "path": "assets/uploaded/audio/track-05.mp3",
      "fileModifiedAt": "2026-12-29T00:13:08.537Z"
    },
    {
      "title": "Track 06",
      "id": "track-06",
      "type": "audio",
      "path": "assets/uploaded/audio/track-06.mp3",
      "fileModifiedAt": "2026-12-29T00:13:08.533Z"
    },
    {
      "id": "icon-artwork",
      "type": "image",
      "title": "Artwork",
      "alt": "Framed landscape with mountains and a sun",
      "path": "assets/uploaded/icons/artwork.svg",
      "fileModifiedAt": "2026-12-29T02:39:48.778Z"
    },
    {
      "id": "icon-book",
      "type": "image",
      "title": "Book",
      "alt": "Open book with curved pages",
      "path": "assets/uploaded/icons/book.svg",
      "fileModifiedAt": "2026-12-29T02:41:04.568Z"
    },
    {
      "id": "icon-camera",
      "type": "image",
      "title": "Camera",
      "alt": "Camera with a round lens",
      "path": "assets/uploaded/icons/camera.svg",
      "fileModifiedAt": "2026-12-29T02:40:17.271Z"
    },
    {
      "id": "icon-headphones",
      "type": "image",
      "title": "Headphones",
      "alt": "Over-ear headphones with a curved headband",
      "path": "assets/uploaded/icons/headphones.svg",
      "fileModifiedAt": "2026-12-29T03:22:37.973Z"
    },
    {
      "id": "icon-heart",
      "type": "image",
      "title": "Heart",
      "alt": "Heart outline",
      "path": "assets/uploaded/icons/heart.svg",
      "fileModifiedAt": "2026-12-29T02:40:26.315Z"
    },
    {
      "id": "icon-home",
      "type": "image",
      "title": "Home",
      "alt": "House with a pitched roof and a doorway",
      "path": "assets/uploaded/icons/home.svg",
      "fileModifiedAt": "2026-12-29T02:39:36.745Z"
    },
    {
      "id": "icon-money",
      "type": "image",
      "title": "Money",
      "alt": "Two overlapping banknotes",
      "path": "assets/uploaded/icons/money.svg",
      "fileModifiedAt": "2026-12-29T02:41:38.161Z"
    },
    {
      "id": "icon-monitor",
      "type": "image",
      "title": "Monitor",
      "alt": "Computer monitor on a stand",
      "path": "assets/uploaded/icons/monitor.svg",
      "fileModifiedAt": "2026-12-29T02:40:48.447Z"
    },
    {
      "id": "icon-music",
      "type": "image",
      "title": "Music",
      "alt": "Two musical notes joined by a beam",
      "path": "assets/uploaded/icons/music.svg",
      "fileModifiedAt": "2026-12-29T03:23:38.948Z"
    },
    {
      "id": "icon-paint-brush",
      "type": "image",
      "title": "Paint Brush",
      "alt": "Paintbrush angled toward the upper right",
      "path": "assets/uploaded/icons/paint-brush.svg",
      "fileModifiedAt": "2026-12-29T03:22:37.979Z"
    },
    {
      "id": "icon-star",
      "type": "image",
      "title": "Star",
      "alt": "Five-pointed star outline",
      "path": "assets/uploaded/icons/star.svg",
      "fileModifiedAt": "2026-12-29T02:40:29.578Z"
    },
    {
      "id": "icon-writing",
      "type": "image",
      "title": "Writing",
      "alt": "Pencil poised over a sheet of paper",
      "path": "assets/uploaded/icons/writing.svg",
      "fileModifiedAt": "2026-12-29T02:41:12.510Z"
    },
    {
      "id": "site-logo",
      "type": "image",
      "title": "Portfolio Logo",
      "alt": "Paintbrush and musical note in a purple circle",
      "path": "assets/core/icons/other/logo.svg"
    },
    {
      "id": "test-resume",
      "title": "Test Resume",
      "type": "other",
      "path": "assets/uploaded/other/test-resume.pdf",
      "fileModifiedAt": "2026-12-29T04:58:07.873Z"
    },
    {
      "id": "profile-photo",
      "type": "image",
      "title": "Profile Photo",
      "alt": "Portrait of the student",
      "path": "assets/uploaded/images/student.webp",
      "fileModifiedAt": "2026-12-29T00:17:34.772Z"
    }
  ]
};
