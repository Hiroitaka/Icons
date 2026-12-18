// ESTE ES EL UNICO ARCHIVO QUE EDITAS PARA AGREGAR ANIME Y CAPITULOS.
//
// CLAVE_API_DRIVE: tu clave de Google Cloud (restringida a hiroitaka.github.io
// y a la API de Google Drive). Va entre las comillas, sin espacios.
//
// Para cada anime:
// - id: nombre corto, sin espacios ni tildes, y distinto para cada anime.
// - portada: ruta de la imagen, por ejemplo "portadas/black-clover.jpg".
//   Si la dejas en "" se muestra un cuadro de color.
//
// Para cada capitulo:
// - drive1080 y drive4k: pega el enlace de la CARPETA de Drive que contiene las
//   imagenes de ese capitulo en esa calidad. La carpeta debe estar compartida como
//   "Cualquier persona con el enlace". Si lo dejas en "" la pagina dice que aun
//   no esta disponible.

const NOMBRE_SITIO = "My Screenshots";

const CLAVE_API_DRIVE = "AIzaSyAQBMUEmRNkHiJI3lsyJN0aQWq5bcKjh3c";

const ANIMES = [
  {
    id: "Even The Student Council Has Its Holes!-s1",
    titulo: "Even The Student Council Has Its Holes!",
    temporada: "Season 1",
    portada: "",
    capitulos: [
      {
        numero: 1,
        portada: "",
        drive1080: "https://drive.google.com/drive/folders/1ckqxIU9qMMQXaiJMZpErT5iHgwGc9hwu?usp=sharing",
        drive4k: "",
      },
      { numero: 2, portada: "", drive1080: "", drive4k: "" },
      { numero: 3, portada: "", drive1080: "", drive4k: "" },
    ],
  },
  {
    id: "bocchi-the-rock",
    titulo: "Bocchi the Rock!",
    temporada: "Season 1",
    portada: "",
    capitulos: [
      { numero: 1, portada: "", drive1080: "", drive4k: "" },
      { numero: 2, portada: "", drive1080: "", drive4k: "" },
    ],
  },
];
