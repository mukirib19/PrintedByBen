import Docxtemplater from 'docxtemplater';
import PizZip from 'pizzip';

console.log("Creating docxtemplater instance without options");
const zip = new PizZip();
zip.file("word/document.xml", "<w:document><w:body><w:p><w:r><w:t>{fullName}</w:t></w:r></w:p></w:body></w:document>");
const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });
console.log("Tokens with default:", doc.getZip().files["word/document.xml"].asText());
