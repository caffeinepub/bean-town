import Map "mo:core/Map";
import List "mo:core/List";
import Time "mo:core/Time";
import Float "mo:core/Float";
import Int "mo:core/Int";
import Array "mo:core/Array";
import Text "mo:core/Text";
import Order "mo:core/Order";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";

actor {
  // Initialize the access control system
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // User Profile System
  public type UserProfile = {
    name : Text;
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Game Types
  type Player = {
    id : Text;
    name : Text;
    x : Float;
    y : Float;
    color : Text;
    score : Int;
    lastSeen : Time.Time;
    owner : Principal;
  };

  module Player {
    public func compare(player1 : Player, player2 : Player) : Order.Order {
      switch (Int.compare(player1.score, player2.score)) {
        case (#equal) { Text.compare(player1.id, player2.id) };
        case (order) { order };
      };
    };
  };

  type ScoreEntry = {
    playerId : Text;
    gameName : Text;
    score : Int;
  };

  module ScoreEntry {
    public func compare(entry1 : ScoreEntry, entry2 : ScoreEntry) : Order.Order {
      Int.compare(entry2.score, entry1.score);
    };
  };

  let players = Map.empty<Text, Player>();
  let scores = List.empty<ScoreEntry>();

  public shared ({ caller }) func joinGame(name : Text, color : Text) : async Player {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can join the game");
    };

    let id = caller.toText() # "-" # name;
    let player : Player = {
      id;
      name;
      x = 0.0;
      y = 0.0;
      color;
      score = 0;
      lastSeen = Time.now();
      owner = caller;
    };
    players.add(id, player);
    player;
  };

  public shared ({ caller }) func updatePosition(playerId : Text, x : Float, y : Float) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update position");
    };

    let player = players.get(playerId);
    switch (player) {
      case (null) { Runtime.trap("Player not found") };
      case (?p) {
        if (p.owner != caller and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only update your own position");
        };
        let updatedPlayer : Player = {
          id = p.id;
          name = p.name;
          x;
          y;
          color = p.color;
          score = p.score;
          lastSeen = Time.now();
          owner = p.owner;
        };
        players.add(playerId, updatedPlayer);
      };
    };
  };

  public query ({ caller }) func getPlayers() : async [Player] {
    let activePlayers = List.empty<Player>();
    let now = Time.now();
    for ((_, p) in players.entries()) {
      if (now - p.lastSeen < 10_000_000_000) {
        activePlayers.add(p);
      };
    };
    activePlayers.toArray();
  };

  public shared ({ caller }) func changeColor(playerId : Text, color : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can change color");
    };

    let player = players.get(playerId);
    switch (player) {
      case (null) { Runtime.trap("Player not found") };
      case (?p) {
        if (p.owner != caller and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only change your own color");
        };
        let updatedPlayer : Player = {
          id = p.id;
          name = p.name;
          x = p.x;
          y = p.y;
          color;
          score = p.score;
          lastSeen = Time.now();
          owner = p.owner;
        };
        players.add(playerId, updatedPlayer);
      };
    };
  };

  public shared ({ caller }) func submitScore(playerId : Text, gameName : Text, score : Int) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can submit scores");
    };

    let player = players.get(playerId);
    switch (player) {
      case (null) { Runtime.trap("Player not found") };
      case (?p) {
        if (p.owner != caller and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only submit scores for yourself");
        };
        let scoreEntry : ScoreEntry = {
          playerId;
          gameName;
          score;
        };
        scores.add(scoreEntry);
      };
    };
  };

  public query ({ caller }) func getLeaderboard() : async [ScoreEntry] {
    let sortedScores = scores.toArray().sort();
    let topScores = List.empty<ScoreEntry>();
    var count = 0;
    for (entry in sortedScores.values()) {
      if (count >= 10) { return topScores.toArray() };
      topScores.add(entry);
      count += 1;
    };
    topScores.toArray();
  };

  public shared ({ caller }) func heartbeat(playerId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can send heartbeat");
    };

    let player = players.get(playerId);
    switch (player) {
      case (null) { Runtime.trap("Player not found") };
      case (?p) {
        if (p.owner != caller and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only update your own heartbeat");
        };
        let updatedPlayer : Player = {
          id = p.id;
          name = p.name;
          x = p.x;
          y = p.y;
          color = p.color;
          score = p.score;
          lastSeen = Time.now();
          owner = p.owner;
        };
        players.add(playerId, updatedPlayer);
      };
    };
  };
};
