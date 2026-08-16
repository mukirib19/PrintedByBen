import { Document, Packer, Paragraph, TextRun } from 'docx';
import fs from 'fs';
import { scanTemplateTokens, mergeCustomTemplate } from './src/engine/customTemplateEngine';

async function runTest() {
  console.log("Generating Example Template...");
  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({ children: [new TextRun({ text: "{fullName}", bold: true, size: 48 })] }),
        new Paragraph({ text: "{role} | {email} | {phoneNumber}" }),
        new Paragraph({ text: "Profile", heading: "Heading1" }),
        new Paragraph({ text: "{personalProfile}" }),
        new Paragraph({ text: "Experience", heading: "Heading1" }),
        new Paragraph({ text: "{#experience}" }),
        new Paragraph({ children: [new TextRun({ text: "{role} at {organization}", bold: true })] }),
        new Paragraph({ text: "{period}" }),
        new Paragraph({ text: "{duties}" }),
        new Paragraph({ text: "{/experience}" }),
        new Paragraph({ text: "Education", heading: "Heading1" }),
        new Paragraph({ text: "{#education}" }),
        new Paragraph({ text: "{qualification} - {school} ({period})" }),
        new Paragraph({ text: "{/education}" }),
        new Paragraph({ text: "Skills (Inline)", heading: "Heading1" }),
        new Paragraph({ text: "{skills}" }),
        new Paragraph({ text: "Skills (Loop)", heading: "Heading1" }),
        new Paragraph({ text: "{#skillsList}" }),
        new Paragraph({ text: "• {.}" }),
        new Paragraph({ text: "{/skillsList}" }),
      ],
    }],
  });
  
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync('test-example.docx', buffer);
  console.log("Generated test-example.docx");

  console.log("Scanning Tokens...");
  // Convert Node Buffer to ArrayBuffer for PizZip
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
  const report = await scanTemplateTokens(arrayBuffer);
  console.log("Report:", report);

  console.log("Merging Data...");
  const mockConfig: any = {
    contactInfo: { fullName: "Alice Tester", email: "alice@test.com", phoneNumber: "123-456", linkedIn: "", portfolio: "", github: "" },
    role: "Lead Engineer",
    personalProfile: "Testing the merge capabilities.",
    skills: ["React", "TypeScript", "Node"],
    languages: ["English"],
    hobbies: ["Reading"],
    experience: [
      { id: '1', role: "Senior Dev", organization: "Tech Corp", period: "2020-2023", duties: "Wrote code.", referees: "" },
      { id: '2', role: "Junior Dev", organization: "Startup Inc", period: "2018-2020", duties: "Fixed bugs.", referees: "" }
    ],
    education: [
      { id: '1', qualification: "BSc Computer Science", school: "University X", period: "2014-2018", referee: "" }
    ]
  };

  const mergedBuffer = await mergeCustomTemplate(arrayBuffer, mockConfig);
  fs.writeFileSync('test-output.docx', Buffer.from(mergedBuffer));
  console.log("Merged output saved to test-output.docx.");
  
  console.log("Test Passed Successfully.");
}

runTest().catch(console.error);
