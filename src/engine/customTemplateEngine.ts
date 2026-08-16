import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import type { CVConfig } from '../types';

export interface TokenReport {
  foundTokens: string[];
  missingTokens: string[];
  unrecognizedTokens: string[];
}

const SUPPORTED_TOKENS = [
  'fullName', 'phoneNumber', 'email', 'linkedIn', 'portfolio', 'github', 
  'role', 'personalProfile', 'skills', 'languages', 'hobbies',
  '#experience', '#education',
  '#skillsList', '#languagesList', '#hobbiesList' // Loop-friendly versions
];

const SECTION_TOKENS = {
  experience: ['role', 'period', 'organization', 'duties', 'referees'],
  education: ['qualification', 'period', 'school', 'referee'],
  skillsList: ['.'],
  languagesList: ['.'],
  hobbiesList: ['.']
};

/**
 * Scans a DOCX file for docxtemplater tags.
 * We manually extract the document.xml and strip all XML tags before regex scanning.
 * This completely avoids the "split run" issue where Word splits {{fullName}} into {{full</w:t>...<w:t>Name}}
 */
export async function scanTemplateTokens(fileData: ArrayBuffer): Promise<TokenReport> {
  try {
    const zip = new PizZip(fileData);
    const docXml = zip.files['word/document.xml'];
    if (!docXml) {
      throw new Error("Invalid .docx file: word/document.xml not found.");
    }
    
    const xmlContent = docXml.asText();
    // Strip all XML tags to recombine split text runs
    const plainText = xmlContent.replace(/<[^>]+>/g, '');
    
    const foundTokens = new Set<string>();
    
    // Match simple tags {{tag}} and loops {#loop}
    // Variables: \{([^}#]+)\}
    // Loops: \{#([^}]+)\}
    
    const varRegex = /\{([^}#\s]+)\}/g;
    const loopRegex = /\{#\s*([^}\s]+)\s*\}/g;

    let match;
    while ((match = varRegex.exec(plainText)) !== null) {
      foundTokens.add(match[1].trim());
    }
    while ((match = loopRegex.exec(plainText)) !== null) {
      foundTokens.add(`#${match[1].trim()}`);
    }

    const foundArr = Array.from(foundTokens);
    
    // Categorize
    const matchedSupported = foundArr.filter(t => SUPPORTED_TOKENS.includes(t) || isSectionToken(t));
    const missing = SUPPORTED_TOKENS.filter(t => !matchedSupported.includes(t) && !t.startsWith('#')); // Only report missing top-level simple tokens, not loops
    const unrecognized = foundArr.filter(t => !SUPPORTED_TOKENS.includes(t) && !isSectionToken(t));

    return {
      foundTokens: matchedSupported,
      missingTokens: missing,
      unrecognizedTokens: unrecognized
    };

  } catch (error: any) {
    throw new Error(`Failed to scan template: ${error.message}`);
  }
}

function isSectionToken(token: string): boolean {
  for (const [, fields] of Object.entries(SECTION_TOKENS)) {
    if (fields.includes(token)) return true;
  }
  return false;
}

/**
 * Merges the CV Config into the DOCX file and returns the generated ArrayBuffer
 */
export async function mergeCustomTemplate(fileData: ArrayBuffer, config: CVConfig): Promise<ArrayBuffer> {
  const zip = new PizZip(fileData);
  
  // Configure docxtemplater
  // linebreaks: true allows \n in textareas (like profile/duties) to render as newlines in Word
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true, 
  });

  // Prepare data payload
  const data = {
    fullName: config.contactInfo.fullName,
    phoneNumber: config.contactInfo.phoneNumber,
    email: config.contactInfo.email,
    linkedIn: config.contactInfo.linkedIn,
    portfolio: config.contactInfo.portfolio,
    github: config.contactInfo.github,
    role: config.role,
    personalProfile: config.personalProfile,
    
    // Flat comma-separated lists for inline use
    skills: config.skills.join(', '),
    languages: config.languages.join(', '),
    hobbies: config.hobbies.join(', '),

    // Loop-friendly versions of lists
    skillsList: config.skills.map(s => ({ '.': s })),
    languagesList: config.languages.map(l => ({ '.': l })),
    hobbiesList: config.hobbies.map(h => ({ '.': h })),

    // Complex loops
    experience: config.experience,
    education: config.education,
  };

  try {
    // Render the document
    doc.render(data);
  } catch (error: any) {
    // Catch compilation errors (e.g. unclosed loops)
    if (error.properties && error.properties.errors instanceof Array) {
      const errorMessages = error.properties.errors.map((e: any) => e.message || e.name).join(', ');
      throw new Error(`Template syntax error: ${errorMessages}`);
    }
    throw new Error(`Template render error: ${error.message}`);
  }

  // Generate the zip output
  const out = doc.getZip().generate({
    type: 'arraybuffer',
    compression: 'DEFLATE',
  });

  return out as ArrayBuffer;
}
