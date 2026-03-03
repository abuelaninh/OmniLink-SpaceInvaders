/**
 * Advanced Master Agent for Space Invaders
 * Faster logic, better tracking, suitable for higher levels.
 */

interface Alien { x: number; y: number; }
interface Bullet { x: number; y: number; }
interface GameState {
    type: "state";
    shipX: number;
    shipWidth?: number;
    bullet: Bullet | null;
    aliens: Alien[];
    score: number;
    lives: number;
    level: number;
    gameOver: boolean;
}
interface AgentAction {
    type: "action";
    move: "left" | "right" | "stop";
    shoot?: boolean;
}

const WS_URL = "ws://localhost:6789/agent_invaders";

function startMasterAgentLoop() {
    console.log(`🚀 Space Invaders Master Agent Started. Connecting to ${WS_URL}...`);
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => console.log("✅ [MASTER AGENT]: Linked to Game Server.");

    ws.onmessage = (event: MessageEvent) => {
        try {
            const gameState: GameState = JSON.parse(event.data);
            if (gameState.type !== "state" || gameState.gameOver) return;

            const shipWidth = gameState.shipWidth || 40;
            const shipCenter = gameState.shipX + (shipWidth / 2);
            // Tight tolerance for advanced handling
            const tolerance = 4;

            let targetAlien: Alien | null = null;
            if (gameState.aliens && gameState.aliens.length > 0) {
                targetAlien = gameState.aliens.reduce((prev, curr) => {
                    if (curr.y > prev.y) return curr;
                    if (curr.y === prev.y) {
                        return Math.abs(curr.x - shipCenter) < Math.abs(prev.x - shipCenter) ? curr : prev;
                    }
                    return prev;
                });
            }

            let moveCmd: "left" | "right" | "stop" = "stop";
            let shootCmd = false;

            if (targetAlien) {
                if (shipCenter < targetAlien.x - tolerance) {
                    moveCmd = "right";
                } else if (shipCenter > targetAlien.x + tolerance) {
                    moveCmd = "left";
                } else {
                    moveCmd = "stop";
                    if (!gameState.bullet) shootCmd = true;
                }
            }

            const actionPayload: AgentAction = { type: "action", move: moveCmd };
            if (shootCmd) actionPayload.shoot = true;
            ws.send(JSON.stringify(actionPayload));

        } catch (error) {
            console.error("❌ Parse error:", error);
        }
    };

    ws.onclose = () => {
        console.log("🔌 [DISCONNECTED]: Retrying in 2s...");
        setTimeout(startMasterAgentLoop, 2000);
    };
    ws.onerror = (error: Event) => console.error("⚠️ WebSocket Error");
}

startMasterAgentLoop();
export { };
