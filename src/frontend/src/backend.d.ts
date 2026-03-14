import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Player {
    x: number;
    y: number;
    id: string;
    owner: Principal;
    name: string;
    color: string;
    score: bigint;
    lastSeen: Time;
}
export type Time = bigint;
export interface ScoreEntry {
    playerId: string;
    score: bigint;
    gameName: string;
}
export interface UserProfile {
    name: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    changeColor(playerId: string, color: string): Promise<void>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getLeaderboard(): Promise<Array<ScoreEntry>>;
    getPlayers(): Promise<Array<Player>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    heartbeat(playerId: string): Promise<void>;
    isCallerAdmin(): Promise<boolean>;
    joinGame(name: string, color: string): Promise<Player>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    submitScore(playerId: string, gameName: string, score: bigint): Promise<void>;
    updatePosition(playerId: string, x: number, y: number): Promise<void>;
}
