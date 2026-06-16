const fs = require('fs');
const { PDFParse } = require('pdf-parse');

const pdfBuffer = fs.readFileSync('./Harrington_House_Website_Articles.pdf');
const parser = new PDFParse({ data: pdfBuffer });

parser.getText()
  .then(res => {
    fs.writeFileSync('./Harrington_House_Website_Articles.txt', res.text);
    console.log('PDF text extracted to Harrington_House_Website_Articles.txt successfully');
  })
  .catch(err => {
    console.error('Error extracting text:', err);
  });
