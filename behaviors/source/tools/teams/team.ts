import { type Player, world } from "@minecraft/server";
import { ColorCode } from "../shared/colorCodes";
import { DyeColorId } from "../shared/dyeColorId";
import { PlayerManager } from "../shared/playerManager";
import type { EliminationManager, PlayerEliminationEvent } from "./eliminationManager";

export class Team {
	public name: string;
	public maxPlayers: number;
	public colorCode: ColorCode;
	public dyeColor: DyeColorId;
	private readonly _activePlayers: PlayerManager;
	private readonly _eliminatedPlayers: PlayerManager;
	private _eliminationManager: EliminationManager | null;

	public constructor(name: string, maxPlayers: number) {
		this.name = name;
		this.maxPlayers = maxPlayers;
		this.colorCode = ColorCode.White;
		this.dyeColor = DyeColorId.White;
		this._activePlayers = new PlayerManager();
		this._eliminatedPlayers = new PlayerManager();
		this._eliminationManager = null;
	}

	public get displayName(): string {
		return `${this.colorCode}${this.name}§r`;
	}

	public get eliminationManager(): EliminationManager | null {
		return this._eliminationManager;
	}

	public set eliminationManager(manager: EliminationManager | null) {
		if (this._eliminationManager !== null) {
			this._eliminationManager.shutdown();
		}
		if (manager === null) {
			this._eliminationManager = null;
		} else {
			this._eliminationManager = manager;
			this._eliminationManager.onPlayerElimination.subscribe(this.handleElimination);
		}
	}

	private handleElimination = (event: PlayerEliminationEvent): void => {
		this._activePlayers.remove(event.playerId);
		if (event.player === null) {
			// Player disconnected
			this._eliminatedPlayers.remove(event.playerId);
		} else {
			this._eliminatedPlayers.add(event.player);
		}
	};

	public shutdown(): void {
		this.reset();
		this._activePlayers.shutdown();
		this._eliminatedPlayers.shutdown();
		if (this._eliminationManager !== null) {
			this._eliminationManager.shutdown();
		}
	}

	public join(player: Player): boolean {
		// Not doing this._eliminatedPlayers.has() so an eliminated player can be added back to a team using this.join()
		if (this._activePlayers.has(player) || this._activePlayers.size >= this.maxPlayers) {
			return false;
		}
		const oldTeam: Team | undefined = Team._globalPlayerIds.get(player.id);
		if (oldTeam !== undefined) {
			oldTeam.leave(player);
		}
		this._activePlayers.add(player);
		Team._globalPlayerIds.set(player.id, this);
		if (this._eliminationManager !== null) {
			this._eliminationManager.addPlayer(player);
		}
		player.nameTag = `${this.colorCode}${player.name}§r`;
		player.chatNamePrefix = this.colorCode;
		player.sendMessage(`§7Joined team: ${this.displayName}`);
		return true;
	}

	public leave(player: Player): boolean {
		if (!(this._activePlayers.remove(player) || this._eliminatedPlayers.remove(player))) {
			return false;
		}
		Team._globalPlayerIds.delete(player.id);
		if (this._eliminationManager !== null) {
			this._eliminationManager.removePlayer(player);
		}
		Team.clearPlayerStyle(player);
		return true;
	}

	public reset(): void {
		for (const p of this._activePlayers.getPlayerIds()) {
			Team._globalPlayerIds.delete(p);
			this._activePlayers.remove(p);
		}
		for (const p of this._eliminatedPlayers.getPlayerIds()) {
			Team._globalPlayerIds.delete(p);
			this._eliminatedPlayers.remove(p);
		}
		if (this._eliminationManager !== null) {
			this._eliminationManager.clearPlayers();
		}
	}

	public getActivePlayers(): Player[] {
		return this._activePlayers.getAll();
	}

	public getEliminatedPlayers(): Player[] {
		return this._eliminatedPlayers.getAll();
	}

	public static clearPlayerStyle(player: Player): void {
		player.nameTag = player.name;
		player.chatNamePrefix = "";
		player.chatNameSuffix = "";
	}

	public static clearAllPlayerStyles(): void {
		for (const p of world.getAllPlayers()) {
			Team.clearPlayerStyle(p);
		}
	}

	private static _globalPlayerIds = new Map<string, Team>();

	public static findPlayer(playerId: string): Team | undefined {
		return Team._globalPlayerIds.get(playerId);
	}
}
