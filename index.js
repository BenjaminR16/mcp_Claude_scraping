import { Client, StdioClientTransport } from "@modelcontextprotocol/client";
import "dotenv/config"
import { Ollama } from "ollama";
import fs from "fs"

//1. inicializamos ollama
const ai = new Ollama({
    host: "https://ollama.com", // Tu endpoint
    headers: { Authorization: "Bearer " + process.env.OLLAMA_API_KEY },
});

// Función que envía un mapa de accesibilidad y una instrucción a una IA
// para que devuelva únicamente el texto exacto del elemento solicitado.
async function pensarSiguienteAccion(mapaWeb, objetivo) {
    const agente = fs.readFileSync('agente.md', 'utf-8') //leemos el markdown dode tiene el prompt
    const prompt = agente.replace('${objetivo}', objetivo).replace('${mapaWeb}', mapaWeb) //aqui reemplazamos el texto con las variables pasandole el objetivo y el mapa

    process.stdout.write("🧠 Pensando... ");

    const response = await ai.chat({
        model: "gpt-oss:120b",
        messages: [
            { role: "user", content: prompt }
        ],
        stream: false,
    });

    const orden = response.message.content.trim();

    console.log(`¡Decidido! -> ${orden}`);
    return orden;
}
//agente de scraping con Playwright e ia
async function orquestarAgenteScraping() {
    const transport = new StdioClientTransport({
        command: 'npx',
        args: ['-y', '@playwright/mcp@latest']
    });

    const client = new Client({ name: 'AgenteIA_Clase', version: '1.0.0' });

    try {
        console.log("🌐 Conectando el cuerpo robótico (Playwright)...");
        await client.connect(transport);

        // 1. Navega a la web objetivo
        console.log("🚀 Navegando a https://www.npmjs.com/package/@react-three/fiber ...");
        await client.callTool({
            name: "browser_navigate",
            arguments: { url: "https://www.npmjs.com/package/@react-three/fiber" }
        });

        // 2. Obtiene el mapa de accesibilidad (snapshot)
        console.log("📸 Tomando foto estructural de la web...");
        const resultadoScraping = await client.callTool({
            name: "browser_snapshot",
            arguments: {}
        });

        const textoExtraido = resultadoScraping.content[0].text;

        // Guarda el mapa en un archivo local
        fs.writeFileSync("mapa_actual.md", textoExtraido, 'utf-8');


        // 3. Envía el mapa a la IA para decidir qué elemento usar
        console.log("\n🤖 Pasando el control a la Inteligencia Artificial...");

        //aqui le pasmos a la funcion el mapa y el objetivo
        const decisionIA = await pensarSiguienteAccion(
            textoExtraido,
            "Quiero guardar los datos en mi archivo data.txt."
        );

        //  escribo lo que la ia decidio dentro del fichero data.txt 
        //  en caso de que no encuentre el archivo lo crea gracias a la libreria fs
        fs.writeFileSync("data.txt", decisionIA, "utf-8");

        // console.log(`\n\n✅ La IA decidió que el objetivo es: [${decisionIA}]`);

    } catch (error) {
        console.error("\n❌ Error en el agente:", error);
    } finally {
        console.log("\n🧹 Apagando sistemas...");
        await client.close();
    }
}
orquestarAgenteScraping()