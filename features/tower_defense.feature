Feature: the rules of the tower defense game

  Scenario: A new game starts fresh
    When I run "new_game" with:
      | starting_lives | starting_gold | path_length |
      | 20             | 150           | 3           |
    Then the output is "started":
      | lives       | gold | wave_number | tick_count |
      | 20          | 150  | 0           | 0          |

  Scenario: A tower is placed for the cost of the tower
    When I run "place_tower" with:
      | state.wave_number | state.lives | state.gold | state.tick_count | state.path | state.towers | state.enemies | state.tower_specs | state.enemy_specs | cell.col | cell.row | kind |
      | 0 | 20 | 150 | 0 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [] | [] | {"basic":{"cost":50,"damage":10,"range":2,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8}} | 2 | 1 | basic |
    Then the output is "placed":
      | gold | lives | tick_count |
      | 100  | 20   | 0          |

  Scenario: Placing on a cell with a tower is refused
    When I run "place_tower" with:
      | state.wave_number | state.lives | state.gold | state.tick_count | state.path | state.towers | state.enemies | state.tower_specs | state.enemy_specs | cell.col | cell.row | kind |
      | 0 | 20 | 150 | 0 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"cell":{"col":2,"row":0},"kind":"basic","tier":1,"invested":50}] | [] | {"basic":{"cost":50,"damage":10,"range":2,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8}} | 2 | 0 | basic |
    Then the output is "refused":
      | gold |
      | 150  |

  Scenario: Placing without enough gold is refused
    When I run "place_tower" with:
      | state.wave_number | state.lives | state.gold | state.tick_count | state.path | state.towers | state.enemies | state.tower_specs | state.enemy_specs | cell.col | cell.row | kind |
      | 0 | 20 | 20 | 0 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [] | [] | {"basic":{"cost":50,"damage":10,"range":2,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8}} | 2 | 1 | basic |
    Then the output is "refused":
      | gold |
      | 20   |

  Scenario: A tower is sold for a refund of half of the invested gold
    When I run "sell_tower" with:
      | state.wave_number | state.lives | state.gold | state.tick_count | state.path | state.towers | state.enemies | state.tower_specs | state.enemy_specs | cell.col | cell.row |
      | 0 | 20 | 100 | 0 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"cell":{"col":2,"row":0},"kind":"basic","tier":1,"invested":50}] | [] | {"basic":{"cost":50,"damage":10,"range":2,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8}} | 2 | 0 |
    Then the output is "sold":
      | gold |
      | 125  |

  Scenario: Selling a cell without a tower is refused
    When I run "sell_tower" with:
      | state.wave_number | state.lives | state.gold | state.tick_count | state.path | state.towers | state.enemies | state.tower_specs | state.enemy_specs | cell.col | cell.row |
      | 0 | 20 | 100 | 0 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [] | [] | {"basic":{"cost":50,"damage":10,"range":2,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8}} | 2 | 0 |
    Then the output is "refused":
      | gold |
      | 100  |

  Scenario: A wave starts with its enemies appended
    When I run "start_wave" with:
      | state.wave_number | state.lives | state.gold | state.tick_count | state.path | state.towers | state.enemies | state.tower_specs | state.enemy_specs | new_enemies |
      | 0 | 20 | 100 | 0 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [] | [] | {"basic":{"cost":50,"damage":10,"range":2,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8}} | [{"id":1,"kind":"runner","hp":10,"position":0}] |
    Then the output is "wave_started":
      | wave_number |
      | 1           |

  Scenario: A tick advances the clock and keeps the board
    When I run "tick" with:
      | state.wave_number | state.lives | state.gold | state.tick_count | state.path | state.towers | state.enemies | state.tower_specs | state.enemy_specs |
      | 0 | 20 | 100 | 0 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [] | [{"id":1,"kind":"runner","hp":10,"position":0}] | {"basic":{"cost":50,"damage":10,"range":2,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8}} |
    Then the output is "ticked":
      | tick_count |
      | 1          |

  Scenario: An enemy that reaches the end of the path costs a life
    When I run "tick" with:
      | state.wave_number | state.lives | state.gold | state.tick_count | state.path | state.towers | state.enemies | state.tower_specs | state.enemy_specs |
      | 0 | 20 | 100 | 0 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [] | [{"id":1,"kind":"runner","hp":10,"position":1}] | {"basic":{"cost":50,"damage":10,"range":2,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8}} |
    Then the output is "ticked":
      | lives |
      | 19   |

  Scenario: A tower kills an enemy in range and collects the reward
    When I run "tick" with:
      | state.wave_number | state.lives | state.gold | state.tick_count | state.path | state.towers | state.enemies | state.tower_specs | state.enemy_specs |
      | 0 | 20 | 100 | 0 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"cell":{"col":1,"row":0},"kind":"basic","tier":1,"invested":50}] | [{"id":1,"kind":"runner","hp":10,"position":1}] | {"basic":{"cost":50,"damage":10,"range":2,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8}} |
    Then the output is "ticked":
      | gold |
      | 108  |

  Scenario: A tower is rejected when its cell is negative
    When I check a "tower" with:
      | cell.col | cell.row | kind  | tier | invested |
      | -1       | 0        | basic | 1    | 50       |
    Then the value is rejected by "minimum" of "cell_col"

  Scenario: A tower is rejected when the tier is above the maximum
    When I check a "tower" with:
      | cell.col | cell.row | kind  | tier | invested |
      | 2        | 1        | basic | 4    | 50       |
    Then the value is rejected by "maximum" of "tower_tier"

  Scenario: A tower is rejected when the invested gold is negative
    When I check a "tower" with:
      | cell.col | cell.row | kind  | tier | invested |
      | 2        | 1        | basic | 1    | -1       |
    Then the value is rejected by "minimum" of "tower_invested"

  Scenario: A tower is rejected when its kind is unknown
    When I check a "tower" with:
      | cell.col | cell.row | kind  | tier | invested |
      | 2        | 1        | arrow | 1    | 50       |
    Then the value is rejected by "enum" of "tower_kind"

  Scenario: A tower spec is rejected when the cost is negative
    When I check a "tower_spec" with:
      | cost | damage | range | rate |
      | -1   | 10     | 2     | 2    |
    Then the value is rejected by "minimum" of "cost"

  Scenario: A tower spec is rejected when the damage is negative
    When I check a "tower_spec" with:
      | cost | damage | range | rate |
      | 50   | -1     | 2     | 2    |
    Then the value is rejected by "minimum" of "damage"

  Scenario: A tower spec is rejected when the range is below one
    When I check a "tower_spec" with:
      | cost | damage | range | rate |
      | 50   | 10     | 0     | 2    |
    Then the value is rejected by "minimum" of "range"

  Scenario: A tower spec is rejected when the rate is below one
    When I check a "tower_spec" with:
      | cost | damage | range | rate |
      | 50   | 10     | 2     | 0    |
    Then the value is rejected by "minimum" of "rate"

  Scenario: An enemy spec is rejected when the hp is below one
    When I check a "enemy_spec" with:
      | hp | speed | reward |
      | 0  | 1     | 8      |
    Then the value is rejected by "minimum" of "spec_hp"

  Scenario: An enemy spec is rejected when the speed is below one
    When I check a "enemy_spec" with:
      | hp | speed | reward |
      | 10 | 0     | 8      |
    Then the value is rejected by "minimum" of "spec_speed"

  Scenario: An enemy spec is rejected when the reward is negative
    When I check a "enemy_spec" with:
      | hp | speed | reward |
      | 10 | 1     | -1     |
    Then the value is rejected by "minimum" of "spec_reward"

  Scenario: An enemy is rejected when its id is negative
    When I check a "enemy" with:
      | id | kind   | hp | position |
      | -1 | runner | 10 | 0        |
    Then the value is rejected by "minimum" of "enemy_id"

  Scenario: An enemy is rejected when its hp is negative
    When I check a "enemy" with:
      | id | kind   | hp | position |
      | 1  | runner | -1 | 0        |
    Then the value is rejected by "minimum" of "enemy_hp"

  Scenario: An enemy is rejected when its position is negative
    When I check a "enemy" with:
      | id | kind   | hp | position |
      | 1  | runner | 10 | -1       |
    Then the value is rejected by "minimum" of "enemy_position"

  Scenario: An enemy is rejected when its kind is unknown
    When I check a "enemy" with:
      | id | kind  | hp | position |
      | 1  | boss  | 10 | 0        |
    Then the value is rejected by "enum" of "enemy_kind"

  Scenario: A game state is rejected when the lives are negative
    When I check a "game_state" with:
      | lives |
      | -1    |
    Then the value is rejected by "minimum" of "lives"

  Scenario: A game state is rejected when the gold is negative
    When I check a "game_state" with:
      | gold |
      | -1   |
    Then the value is rejected by "minimum" of "gold"

  Scenario: A game state is rejected when the tick count is negative
    When I check a "game_state" with:
      | tick_count |
      | -1         |
    Then the value is rejected by "minimum" of "tick_count"

  Scenario: A game state is rejected when the wave number is negative
    When I check a "game_state" with:
      | wave_number |
      | -1          |
    Then the value is rejected by "minimum" of "wave_number"

  Scenario: A game state is rejected when its path is empty
    When I check a "game_state" with:
      | path |
      | []   |
    Then the value is rejected by "minItems" of "path"

  Scenario: A new game request is rejected when the path length is below one
    When I check a "new_game_request" with:
      | starting_lives | starting_gold | path_length |
      | 20             | 150           | 0           |
    Then the value is rejected by "minimum" of "path_length"

  Scenario: A tower is rejected when the row is negative
    When I check a "tower" with:
      | cell.col | cell.row | kind  | tier | invested |
      | 2        | -1       | basic | 1    | 50       |
    Then the value is rejected by "minimum" of "cell_row"

  Scenario: A tower is rejected when the tier is below one
    When I check a "tower" with:
      | cell.col | cell.row | kind  | tier | invested |
      | 2        | 1        | basic | 0    | 50       |
    Then the value is rejected by "minimum" of "tower_tier"
