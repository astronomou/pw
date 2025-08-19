export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (request.method === "POST" && url.pathname === "/api/text") {
      const { text, password, mode } = await request.json();
      if (!password) return Response.json({ error: "Password required" }, { status: 400 });

      try {
        const result = processText(text, password, mode);
        return Response.json({ result });
      } catch (e) {
        return Response.json({ error: e.message }, { status: 500 });
      }
    }

    if (request.method === "POST" && url.pathname === "/api/file") {
      const { data, password, mode, filename } = await request.json();
      if (!password) return new Response("Password required", { status: 400 });

      try {
        const processed = mode === "encrypt"
          ? encryptCSV(data, password)
          : decryptCSV(data, password);

        return new Response(processed, {
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition": `attachment; filename="${mode}_${filename}"`
          }
        });
      } catch (e) {
        return new Response("File processing failed: " + e.message, { status: 500 });
      }
    }

    return new Response("Not found", { status: 404 });
  }
};

// ========== Utility functions ==========

function charToIndex(char) {
  return char.charCodeAt(0) - 32;
}

function indexToChar(index) {
  return String.fromCharCode(index + 32);
}

function processText(text, password, mode) {
  return text.split('\n').map(line => {
    let resultLine = "";
    for (let i = 0; i < line.length; i++) {
      const msgIndex = charToIndex(line[i]);
      const pwdIndex = charToIndex(password[i % password.length]);

      if (msgIndex < 0 || msgIndex > 94) throw new Error(`Invalid character '${line[i]}'`);
      if (pwdIndex < 0 || pwdIndex > 94) throw new Error("Invalid password character");

      const processedIndex = mode === 'encrypt'
        ? (msgIndex + pwdIndex) % 95
        : (msgIndex - pwdIndex + 95) % 95;

      resultLine += indexToChar(processedIndex);
    }
    return resultLine;
  }).join('\n');
}

function encryptCSV(data, password) {
  return data.split('\n').filter(r => r.trim() !== '').map(row => {
    return row.split(',').map(cell => {
      const trimmed = cell.trim();
      return trimmed === "" ? "" : processText(trimmed, password, 'encrypt');
    }).join(',');
  }).join('\n');
}

function decryptCSV(data, password) {
  return data.split('\n').filter(r => r.trim() !== '').map(row => {
    return row.split(',').map(cell => {
      const trimmed = cell.trim();
      return trimmed === "" ? "" : processText(trimmed, password, 'decrypt');
    }).join(',');
  }).join('\n');
}
