Feature: Tower defense match

  Scenario: A new match starts ongoing at wave 1

    When I run "start_match" with:
      | starting_lives |
      |  |

    Then the output is "started":
      | status | gold | lives | wave | tick | next_tower_id | next_enemy_id | cols | rows | towers | enemies |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 4 | 20 | 12 | [] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":2,"lane":"main"},{"enemy_id":2,"kind":"runner","hp":10,"max_hp":10,"position":1,"lane":"main"},{"enemy_id":3,"kind":"runner","hp":10,"max_hp":10,"position":0,"lane":"main"}] |

  Scenario: A new match can start with fewer lives

    When I run "start_match" with:
      | starting_lives |
      | 10 |

    Then the output is "started":
      | status | gold | lives | wave | tick | next_tower_id | next_enemy_id | cols | rows | towers | enemies |
      | ongoing | 100 | 10 | 1 | 0 | 1 | 4 | 20 | 12 | [] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":2,"lane":"main"},{"enemy_id":2,"kind":"runner","hp":10,"max_hp":10,"position":1,"lane":"main"},{"enemy_id":3,"kind":"runner","hp":10,"max_hp":10,"position":0,"lane":"main"}] |

  Scenario: A tower is placed for its cost

    When I run "place_tower" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_type | cell.col | cell.row |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | basic | 1 | 2 |

    Then the output is "placed":
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_id |
      | ongoing | 50 | 20 | 1 | 0 | 2 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":1,"row":2},"invested":50,"cooldown":0}] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | 1 |

  Scenario: Placing outside the board is refused

    When I run "place_tower" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_type | cell.col | cell.row |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | basic | 20 | 0 |

    Then the output is "refused":
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | out of board |

  Scenario: Placing on the path is refused

    When I run "place_tower" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_type | cell.col | cell.row |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | basic | 0 | 0 |

    Then the output is "refused":
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | cell on path |

  Scenario: Placing on an occupied cell is refused

    When I run "place_tower" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_type | cell.col | cell.row |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":1,"row":2},"invested":50,"cooldown":0}] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | basic | 1 | 2 |

    Then the output is "refused":
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":1,"row":2},"invested":50,"cooldown":0}] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | occupied |

  Scenario: Placing without enough gold is refused

    When I run "place_tower" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_type | cell.col | cell.row |
      | ongoing | 30 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | basic | 1 | 2 |

    Then the output is "refused":
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 30 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | not enough gold |

  Scenario: A tower is upgraded for the cost of the upgrade

    When I run "upgrade_tower" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_id |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":1,"row":2},"invested":50,"cooldown":0}] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | 1 |

    Then the output is "upgraded":
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_id |
      | ongoing | 40 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"basic","tier":2,"cell":{"col":1,"row":2},"invested":110,"cooldown":0}] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | 1 |

  Scenario: Upgrading a missing tower is refused

    When I run "upgrade_tower" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_id |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | 99 |

    Then the output is "refused":
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | no such tower |

  Scenario: Upgrading a tower at max tier is refused

    When I run "upgrade_tower" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_id |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"basic","tier":3,"cell":{"col":1,"row":2},"invested":190,"cooldown":0}] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | 1 |

    Then the output is "refused":
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"basic","tier":3,"cell":{"col":1,"row":2},"invested":190,"cooldown":0}] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | already at max tier |

  Scenario: Upgrading without enough gold is refused

    When I run "upgrade_tower" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_id |
      | ongoing | 10 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":1,"row":2},"invested":50,"cooldown":0}] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | 1 |

    Then the output is "refused":
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 10 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":1,"row":2},"invested":50,"cooldown":0}] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | not enough gold |

  Scenario: A tower is sold for half of the invested gold

    When I run "sell_tower" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_id |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":1,"row":2},"invested":50,"cooldown":0}] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | 1 |

    Then the output is "sold":
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_id |
      | ongoing | 125 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | 1 |

  Scenario: Selling a missing tower is refused

    When I run "sell_tower" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_id |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | 99 |

    Then the output is "refused":
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | no such tower |

  Scenario: Enemies never share a path cell

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 3 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0},{"col":3,"row":0},{"col":4,"row":0},{"col":5,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1},{"col":3,"row":1},{"col":4,"row":1},{"col":5,"row":1}] | [] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":2,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":25,"max_hp":25,"position":1,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the output is "advanced":
      | tick | enemies |
      | 1 | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":4,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":25,"max_hp":25,"position":2,"lane":"main"}] |

  Scenario: An enemy advances along the path

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":0,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the output is "advanced":
      | tick | enemies |
      | 1 | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":2,"lane":"main"}] |

  Scenario: An enemy that reaches the end of the path costs a life

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":2,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the output is "advanced":
      | lives |
      | 19 |

  Scenario: A tower kills an enemy in range and collects the reward

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":1,"row":2},"invested":50,"cooldown":0}] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":1,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the output is "advanced":
      | gold |
      | 108 |

  Scenario: A splash tower damages every enemy in range

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"splash","tier":1,"cell":{"col":1,"row":1},"invested":85,"cooldown":0}] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":1,"lane":"main"},{"enemy_id":2,"kind":"runner","hp":10,"max_hp":10,"position":2,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the output is "advanced":
      | gold |
      | 116 |

  Scenario: A new wave starts when the previous wave is cleared

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the output is "advanced":
      | wave | enemies |
      | 2 | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":3,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":25,"max_hp":25,"position":2,"lane":"main"},{"enemy_id":3,"kind":"runner","hp":10,"max_hp":10,"position":1,"lane":"main"},{"enemy_id":4,"kind":"soldier","hp":25,"max_hp":25,"position":0,"lane":"main"}] |

  Scenario: The match is won when wave 10 completes

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs |
      | ongoing | 100 | 20 | 10 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the output is "advanced":
      | status | lives |
      | win | 20 |

  Scenario: The match is lost when lives hit zero

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs |
      | ongoing | 100 | 1 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":2,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the output is "advanced":
      | status | lives |
      | loss | 0 |

  Scenario: A game state is rejected when the status is unknown

    When I check a "match_state" with:
      | status | gold | lives | wave | tick | next_tower_id | next_enemy_id | cols | rows | path | passing_lane | towers | enemies | tower_specs | enemy_specs |
      | banana | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the value is rejected by "enum" of "match_status"

  Scenario: A game state is rejected when the gold is negative

    When I check a "match_state" with:
      | status | gold | lives | wave | tick | next_tower_id | next_enemy_id | cols | rows | path | passing_lane | towers | enemies | tower_specs | enemy_specs |
      | ongoing | -1 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the value is rejected by "minimum" of "gold"

  Scenario: A game state is rejected when the lives are negative

    When I check a "match_state" with:
      | status | gold | lives | wave | tick | next_tower_id | next_enemy_id | cols | rows | path | passing_lane | towers | enemies | tower_specs | enemy_specs |
      | ongoing | 100 | -1 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the value is rejected by "minimum" of "lives"

  Scenario: A game state is rejected when the wave is below one

    When I check a "match_state" with:
      | status | gold | lives | wave | tick | next_tower_id | next_enemy_id | cols | rows | path | passing_lane | towers | enemies | tower_specs | enemy_specs |
      | ongoing | 100 | 20 | 0 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the value is rejected by "minimum" of "wave_number"

  Scenario: A game state is rejected when the tick is negative

    When I check a "match_state" with:
      | status | gold | lives | wave | tick | next_tower_id | next_enemy_id | cols | rows | path | passing_lane | towers | enemies | tower_specs | enemy_specs |
      | ongoing | 100 | 20 | 1 | -1 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the value is rejected by "minimum" of "tick_count"

  Scenario: A game state is rejected when the columns are below one

    When I check a "match_state" with:
      | status | gold | lives | wave | tick | next_tower_id | next_enemy_id | cols | rows | path | passing_lane | towers | enemies | tower_specs | enemy_specs |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 0 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the value is rejected by "minimum" of "cols"

  Scenario: A game state is rejected when the rows are below one

    When I check a "match_state" with:
      | status | gold | lives | wave | tick | next_tower_id | next_enemy_id | cols | rows | path | passing_lane | towers | enemies | tower_specs | enemy_specs |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 0 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the value is rejected by "minimum" of "rows"

  Scenario: A game state is rejected when the path is empty

    When I check a "match_state" with:
      | status | gold | lives | wave | tick | next_tower_id | next_enemy_id | cols | rows | path | passing_lane | towers | enemies | tower_specs | enemy_specs |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [] | [] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the value is rejected by "minItems" of "path"

  Scenario: A game state is rejected when the path is missing

    When I check a "match_state" with:
      | status | gold | lives | wave | tick | next_tower_id | next_enemy_id | cols | rows | path | passing_lane | towers | enemies | tower_specs | enemy_specs |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 |  | [] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the value is rejected by "required" of "match_state"

  Scenario: A cell is rejected when the column is negative

    When I check a "cell" with:
      | col | row |
      | -1 | 1 |

    Then the value is rejected by "minimum" of "cell_col"

  Scenario: A cell is rejected when the row is negative

    When I check a "cell" with:
      | col | row |
      | 1 | -1 |

    Then the value is rejected by "minimum" of "cell_row"

  Scenario: A float cell is rejected when the column is negative

    When I check a "float_cell" with:
      | col | row |
      | -0.5 | 1 |

    Then the value is rejected by "minimum" of "float_cell_col"

  Scenario: A float cell is rejected when the row is negative

    When I check a "float_cell" with:
      | col | row |
      | 1 | -0.5 |

    Then the value is rejected by "minimum" of "float_cell_row"

  Scenario: A cell is rejected when the column is missing

    When I check a "cell" with:
      | col | row |
      |  | 1 |

    Then the value is rejected by "required" of "cell"

  Scenario: A tower is rejected when the type is unknown

    When I check a "tower_record" with:
      | tower_id | kind | tier | cell | invested | cooldown |
      | 1 | banana | 1 | {"col":1,"row":2} | 50 | 0 |

    Then the value is rejected by "enum" of "tower_type"

  Scenario: A tower is rejected when the tier is below one

    When I check a "tower_record" with:
      | tower_id | kind | tier | cell | invested | cooldown |
      | 1 | basic | 0 | {"col":1,"row":2} | 50 | 0 |

    Then the value is rejected by "minimum" of "tower_tier"

  Scenario: A tower is rejected when the tier exceeds three

    When I check a "tower_record" with:
      | tower_id | kind | tier | cell | invested | cooldown |
      | 1 | basic | 4 | {"col":1,"row":2} | 50 | 0 |

    Then the value is rejected by "maximum" of "tower_tier"

  Scenario: A tower is rejected when the invested gold is negative

    When I check a "tower_record" with:
      | tower_id | kind | tier | cell | invested | cooldown |
      | 1 | basic | 1 | {"col":1,"row":2} | -1 | 0 |

    Then the value is rejected by "minimum" of "tower_invested"

  Scenario: A tower is rejected when the cooldown is negative

    When I check a "tower_record" with:
      | tower_id | kind | tier | cell | invested | cooldown |
      | 1 | basic | 1 | {"col":1,"row":2} | 50 | -1 |

    Then the value is rejected by "minimum" of "tower_cooldown"

  Scenario: A tower is rejected when the id is negative

    When I check a "tower_record" with:
      | tower_id | kind | tier | cell | invested | cooldown |
      | -1 | basic | 1 | {"col":1,"row":2} | 50 | 0 |

    Then the value is rejected by "minimum" of "tower_id"

  Scenario: A tower is rejected when the cell is missing

    When I check a "tower_record" with:
      | tower_id | kind | tier | cell | invested | cooldown |
      | 1 | basic | 1 |  | 50 | 0 |

    Then the value is rejected by "required" of "tower_record"

  Scenario: An enemy is rejected when the kind is unknown

    When I check a "enemy_record" with:
      | enemy_id | kind | hp | max_hp | position | lane |
      | 1 | banana | 10 | 0 | 10 | main |

    Then the value is rejected by "enum" of "enemy_kind"

  Scenario: An enemy is rejected when the hp is negative

    When I check a "enemy_record" with:
      | enemy_id | kind | hp | max_hp | position | lane |
      | 1 | runner | -1 | 0 | 10 | main |

    Then the value is rejected by "minimum" of "enemy_hp"

  Scenario: An enemy is rejected when the max hp is below one

    When I check a "enemy_record" with:
      | enemy_id | kind | hp | max_hp | position | lane |
      | 1 | runner | 10 | 0 | 10 | main |

    Then the value is rejected by "minimum" of "enemy_max_hp"

  Scenario: An enemy is rejected when the position is negative

    When I check a "enemy_record" with:
      | enemy_id | kind | hp | max_hp | position | lane |
      | 1 | runner | 10 | 0 | -1 | main |

    Then the value is rejected by "minimum" of "enemy_position"

  Scenario: An enemy is rejected when the id is negative

    When I check a "enemy_record" with:
      | enemy_id | kind | hp | max_hp | position | lane |
      | -1 | runner | 10 | 0 | 10 | main |

    Then the value is rejected by "minimum" of "enemy_id"

  Scenario: An enemy is rejected when the position is missing

    When I check a "enemy_record" with:
      | enemy_id | kind | hp | max_hp | position | lane |
      | 1 | runner | 10 | 10 |  | main |

    Then the value is rejected by "required" of "enemy_record"

  Scenario: A tower spec is rejected when the cost is negative

    When I check a "tower_spec" with:
      | cost | tier_cost_2 | tier_cost_3 | damage | range | rate |
      | -1 | 60 | 80 | 10 | 2 | 2 |

    Then the value is rejected by "minimum" of "cost"

  Scenario: A tower spec is rejected when the damage is below one

    When I check a "tower_spec" with:
      | cost | tier_cost_2 | tier_cost_3 | damage | range | rate |
      | 50 | 60 | 80 | 0 | 2 | 2 |

    Then the value is rejected by "minimum" of "damage"

  Scenario: A tower spec is rejected when the range is below one

    When I check a "tower_spec" with:
      | cost | tier_cost_2 | tier_cost_3 | damage | range | rate |
      | 50 | 60 | 80 | 10 | 0 | 2 |

    Then the value is rejected by "minimum" of "range"

  Scenario: A tower spec is rejected when the rate is below one

    When I check a "tower_spec" with:
      | cost | tier_cost_2 | tier_cost_3 | damage | range | rate |
      | 50 | 60 | 80 | 10 | 2 | 0 |

    Then the value is rejected by "minimum" of "rate"

  Scenario: A tower spec is rejected when the rate is missing

    When I check a "tower_spec" with:
      | cost | tier_cost_2 | tier_cost_3 | damage | range | rate |
      | 50 | 60 | 80 | 10 | 2 |  |

    Then the value is rejected by "required" of "tower_spec"

  Scenario: An enemy spec is rejected when the hp is below one

    When I check a "enemy_spec" with:
      | hp | speed | reward |
      | 0 | 2 | 8 |

    Then the value is rejected by "minimum" of "spec_hp"

  Scenario: An enemy spec is rejected when the speed is below one

    When I check a "enemy_spec" with:
      | hp | speed | reward |
      | 10 | 0 | 8 |

    Then the value is rejected by "minimum" of "spec_speed"

  Scenario: An enemy spec is rejected when the reward is negative

    When I check a "enemy_spec" with:
      | hp | speed | reward |
      | 10 | 2 | -1 |

    Then the value is rejected by "minimum" of "spec_reward"

  Scenario: An enemy spec is rejected when the speed is missing

    When I check a "enemy_spec" with:
      | hp | speed | reward |
      | 10 |  | 8 |

    Then the value is rejected by "required" of "enemy_spec"

  Scenario: A tower result is rejected when the tower id is missing

    When I check a "tower_result" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | tower_id |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |  |

    Then the value is rejected by "required" of "tower_result"

  Scenario: A refusal is rejected when the reason is unknown

    When I check a "place_refusal" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | banana |

    Then the value is rejected by "enum" of "place_refusal_reason"

  Scenario: An upgrade refusal is rejected when the reason is unknown

    When I check a "upgrade_refusal" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | banana |

    Then the value is rejected by "enum" of "upgrade_refusal_reason"

  Scenario: A sell refusal is rejected when the reason is unknown

    When I check a "sell_refusal" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | banana |

    Then the value is rejected by "enum" of "sell_refusal_reason"

  Scenario: A refusal is rejected when the reason is missing

    When I check a "place_refusal" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |  |

    Then the value is rejected by "required" of "place_refusal"

  Scenario: A refusal is rejected when the reason is missing

    When I check a "upgrade_refusal" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |  |

    Then the value is rejected by "required" of "upgrade_refusal"

  Scenario: A refusal is rejected when the reason is missing

    When I check a "sell_refusal" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | reason |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |  |

    Then the value is rejected by "required" of "sell_refusal"
  Scenario: An enemy is rejected when the lane is unknown

    When I check a "enemy_record" with:
      | enemy_id | kind | hp | max_hp | position | lane |
      | 1 | runner | 10 | 10 | 0 | banana |

    Then the value is rejected by "enum" of "lane"

  Scenario: A passing_lane is rejected when it is empty

    When I check a "match_state" with:
      | status | gold | lives | wave | tick | next_tower_id | next_enemy_id | cols | rows | path | passing_lane | towers | enemies | tower_specs | enemy_specs |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the value is rejected by "minItems" of "passing_lane"
  Scenario: A game state is rejected when the mode is unknown

    When I check a "match_state" with:
      | status | gold | lives | wave | tick | next_tower_id | next_enemy_id | cols | rows | path | passing_lane | towers | enemies | tower_specs | enemy_specs | mode |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | banana |

    Then the value is rejected by "enum" of "game_mode"

  Scenario: A match can start in chain lightning mode

    When I run "start_match" with:
      | starting_lives | mode |
      | 20 | chain |

    Then the output is "started":
      | status | gold | lives | wave | tick | mode | chain_hits | lava_cells |
      | ongoing | 100 | 20 | 1 | 0 | chain | [] | [] |

  Scenario: A match can start in time warp mode

    When I run "start_match" with:
      | starting_lives | mode |
      | 20 | rewind |

    Then the output is "started":
      | status | wave | mode | chain_hits | lava_cells |
      | ongoing | 1 | rewind | [] | [] |

  Scenario: A match can start in volcano mode

    When I run "start_match" with:
      | starting_lives | mode |
      | 20 | lava |

    Then the output is "started":
      | status | wave | mode | lava_cells |
      | ongoing | 1 | lava | [] |

  Scenario: A match can start in singularity mode

    When I run "start_match" with:
      | starting_lives | mode |
      | 20 | well |

    Then the output is "started":
      | status | wave | mode | well_cell |
      | ongoing | 1 | well | {"col":13,"row":8} |

  Scenario: Chain lightning bolts hop from enemy to enemy, weakening with each hop

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode |
      | ongoing | 100 | 20 | 1 | 0 | 2 | 4 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0},{"col":3,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1},{"col":3,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":1,"row":2},"invested":50,"cooldown":0}] | [{"enemy_id":1,"kind":"soldier","hp":25,"max_hp":25,"position":0,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":25,"max_hp":25,"position":1,"lane":"main"},{"enemy_id":3,"kind":"soldier","hp":25,"max_hp":25,"position":2,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | chain |

    Then the output is "advanced":
      | tick | mode | chain_hits | enemies |
      | 1 | chain | [{"col":2,"row":0},{"col":1,"row":0},{"col":0,"row":0}] | [{"enemy_id":3,"kind":"soldier","hp":15,"max_hp":25,"position":3,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":18,"max_hp":25,"position":2,"lane":"main"},{"enemy_id":1,"kind":"soldier","hp":20,"max_hp":25,"position":1,"lane":"main"}] |

  Scenario: A chain bolt reaches enemies standing outside the tower's range

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode |
      | ongoing | 100 | 20 | 1 | 0 | 2 | 7 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0},{"col":3,"row":0},{"col":4,"row":0},{"col":5,"row":0},{"col":6,"row":0},{"col":7,"row":0},{"col":8,"row":0},{"col":9,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1},{"col":3,"row":1},{"col":4,"row":1},{"col":5,"row":1},{"col":6,"row":1},{"col":7,"row":1},{"col":8,"row":1},{"col":9,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":2,"row":2},"invested":50,"cooldown":0}] | [{"enemy_id":1,"kind":"soldier","hp":40,"max_hp":40,"position":0,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":40,"max_hp":40,"position":1,"lane":"main"},{"enemy_id":3,"kind":"soldier","hp":40,"max_hp":40,"position":2,"lane":"main"},{"enemy_id":4,"kind":"soldier","hp":40,"max_hp":40,"position":3,"lane":"main"},{"enemy_id":5,"kind":"soldier","hp":40,"max_hp":40,"position":4,"lane":"main"},{"enemy_id":6,"kind":"soldier","hp":40,"max_hp":40,"position":5,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | chain |

    Then the output is "advanced":
      | tick | mode | chain_hits | enemies |
      | 1 | chain | [{"col":3,"row":0},{"col":4,"row":0},{"col":5,"row":0}] | [{"enemy_id":6,"kind":"soldier","hp":35,"max_hp":40,"position":6,"lane":"main"},{"enemy_id":5,"kind":"soldier","hp":33,"max_hp":40,"position":5,"lane":"main"},{"enemy_id":4,"kind":"soldier","hp":30,"max_hp":40,"position":4,"lane":"main"},{"enemy_id":3,"kind":"soldier","hp":40,"max_hp":40,"position":3,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":40,"max_hp":40,"position":2,"lane":"main"},{"enemy_id":1,"kind":"soldier","hp":40,"max_hp":40,"position":1,"lane":"main"}] |

  Scenario: A chain bolt stops where the pack is more than two cells apart

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode |
      | ongoing | 100 | 20 | 1 | 0 | 2 | 3 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0},{"col":3,"row":0},{"col":4,"row":0},{"col":5,"row":0},{"col":6,"row":0},{"col":7,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1},{"col":3,"row":1},{"col":4,"row":1},{"col":5,"row":1},{"col":6,"row":1},{"col":7,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":1,"row":2},"invested":50,"cooldown":0}] | [{"enemy_id":1,"kind":"soldier","hp":40,"max_hp":40,"position":0,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":40,"max_hp":40,"position":4,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | chain |

    Then the output is "advanced":
      | tick | mode | chain_hits | enemies |
      | 1 | chain | [{"col":0,"row":0}] | [{"enemy_id":2,"kind":"soldier","hp":40,"max_hp":40,"position":5,"lane":"main"},{"enemy_id":1,"kind":"soldier","hp":30,"max_hp":40,"position":1,"lane":"main"}] |

  Scenario: A chain bolt dies out after four hops

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode |
      | ongoing | 100 | 20 | 1 | 0 | 2 | 7 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0},{"col":3,"row":0},{"col":4,"row":0},{"col":5,"row":0},{"col":6,"row":0},{"col":7,"row":0},{"col":8,"row":0},{"col":9,"row":0},{"col":10,"row":0},{"col":11,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1},{"col":3,"row":1},{"col":4,"row":1},{"col":5,"row":1},{"col":6,"row":1},{"col":7,"row":1},{"col":8,"row":1},{"col":9,"row":1},{"col":10,"row":1},{"col":11,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":2,"row":2},"invested":50,"cooldown":0}] | [{"enemy_id":1,"kind":"soldier","hp":40,"max_hp":40,"position":2,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":40,"max_hp":40,"position":3,"lane":"main"},{"enemy_id":3,"kind":"soldier","hp":40,"max_hp":40,"position":4,"lane":"main"},{"enemy_id":4,"kind":"soldier","hp":40,"max_hp":40,"position":5,"lane":"main"},{"enemy_id":5,"kind":"soldier","hp":40,"max_hp":40,"position":6,"lane":"main"},{"enemy_id":6,"kind":"soldier","hp":40,"max_hp":40,"position":7,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | chain |

    Then the output is "advanced":
      | tick | mode | chain_hits | enemies |
      | 1 | chain | [{"col":3,"row":0},{"col":4,"row":0},{"col":5,"row":0},{"col":6,"row":0},{"col":7,"row":0}] | [{"enemy_id":6,"kind":"soldier","hp":38,"max_hp":40,"position":8,"lane":"main"},{"enemy_id":5,"kind":"soldier","hp":37,"max_hp":40,"position":7,"lane":"main"},{"enemy_id":4,"kind":"soldier","hp":35,"max_hp":40,"position":6,"lane":"main"},{"enemy_id":3,"kind":"soldier","hp":33,"max_hp":40,"position":5,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":30,"max_hp":40,"position":4,"lane":"main"},{"enemy_id":1,"kind":"soldier","hp":40,"max_hp":40,"position":3,"lane":"main"}] |

  Scenario: A splash tower in chain mode blasts first, then the bolt arcs out of the blast

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode |
      | ongoing | 100 | 20 | 1 | 0 | 2 | 5 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0},{"col":3,"row":0},{"col":4,"row":0},{"col":5,"row":0},{"col":6,"row":0},{"col":7,"row":0},{"col":8,"row":0},{"col":9,"row":0},{"col":10,"row":0},{"col":11,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1},{"col":3,"row":1},{"col":4,"row":1},{"col":5,"row":1},{"col":6,"row":1},{"col":7,"row":1},{"col":8,"row":1},{"col":9,"row":1},{"col":10,"row":1},{"col":11,"row":1}] | [{"tower_id":1,"kind":"splash","tier":1,"cell":{"col":2,"row":2},"invested":85,"cooldown":0}] | [{"enemy_id":1,"kind":"soldier","hp":40,"max_hp":40,"position":2,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":40,"max_hp":40,"position":3,"lane":"main"},{"enemy_id":3,"kind":"soldier","hp":40,"max_hp":40,"position":4,"lane":"main"},{"enemy_id":4,"kind":"soldier","hp":40,"max_hp":40,"position":5,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | chain |

    Then the output is "advanced":
      | tick | mode | chain_hits | enemies |
      | 1 | chain | [{"col":2,"row":0},{"col":3,"row":0},{"col":4,"row":0},{"col":5,"row":0}] | [{"enemy_id":4,"kind":"soldier","hp":34,"max_hp":40,"position":6,"lane":"main"},{"enemy_id":3,"kind":"soldier","hp":31,"max_hp":40,"position":5,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":28,"max_hp":40,"position":4,"lane":"main"},{"enemy_id":1,"kind":"soldier","hp":28,"max_hp":40,"position":3,"lane":"main"}] |

  Scenario: The bolt has nowhere to arc when the blast covers the whole pack

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode |
      | ongoing | 100 | 20 | 1 | 0 | 2 | 3 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0},{"col":3,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1},{"col":3,"row":1}] | [{"tower_id":1,"kind":"splash","tier":1,"cell":{"col":1,"row":2},"invested":85,"cooldown":0}] | [{"enemy_id":1,"kind":"soldier","hp":25,"max_hp":25,"position":0,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":25,"max_hp":25,"position":1,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | chain |

    Then the output is "advanced":
      | tick | mode | chain_hits | enemies |
      | 1 | chain | [{"col":0,"row":0},{"col":1,"row":0}] | [{"enemy_id":2,"kind":"soldier","hp":13,"max_hp":25,"position":2,"lane":"main"},{"enemy_id":1,"kind":"soldier","hp":13,"max_hp":25,"position":1,"lane":"main"}] |

  Scenario: Two towers in chain mode each throw their own bolt

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode |
      | ongoing | 100 | 20 | 1 | 0 | 3 | 7 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0},{"col":3,"row":0},{"col":4,"row":0},{"col":5,"row":0},{"col":6,"row":0},{"col":7,"row":0},{"col":8,"row":0},{"col":9,"row":0},{"col":10,"row":0},{"col":11,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1},{"col":3,"row":1},{"col":4,"row":1},{"col":5,"row":1},{"col":6,"row":1},{"col":7,"row":1},{"col":8,"row":1},{"col":9,"row":1},{"col":10,"row":1},{"col":11,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":2,"row":2},"invested":50,"cooldown":0},{"tower_id":2,"kind":"basic","tier":1,"cell":{"col":6,"row":2},"invested":50,"cooldown":0}] | [{"enemy_id":1,"kind":"soldier","hp":40,"max_hp":40,"position":2,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":40,"max_hp":40,"position":3,"lane":"main"},{"enemy_id":3,"kind":"soldier","hp":40,"max_hp":40,"position":4,"lane":"main"},{"enemy_id":4,"kind":"soldier","hp":40,"max_hp":40,"position":5,"lane":"main"},{"enemy_id":5,"kind":"soldier","hp":40,"max_hp":40,"position":6,"lane":"main"},{"enemy_id":6,"kind":"soldier","hp":40,"max_hp":40,"position":7,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | chain |

    Then the output is "advanced":
      | tick | mode | chain_hits | enemies |
      | 1 | chain | [{"col":3,"row":0},{"col":4,"row":0},{"col":5,"row":0},{"col":6,"row":0},{"col":7,"row":0},{"col":7,"row":0},{"col":6,"row":0},{"col":5,"row":0},{"col":4,"row":0},{"col":3,"row":0}] | [{"enemy_id":6,"kind":"soldier","hp":28,"max_hp":40,"position":8,"lane":"main"},{"enemy_id":5,"kind":"soldier","hp":30,"max_hp":40,"position":7,"lane":"main"},{"enemy_id":4,"kind":"soldier","hp":30,"max_hp":40,"position":6,"lane":"main"},{"enemy_id":3,"kind":"soldier","hp":30,"max_hp":40,"position":5,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":28,"max_hp":40,"position":4,"lane":"main"},{"enemy_id":1,"kind":"soldier","hp":40,"max_hp":40,"position":3,"lane":"main"}] |

  Scenario: The classic match keeps one shot on the leading enemy

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 4 | 20 | 12 | [{"col":1,"row":0},{"col":2,"row":0},{"col":3,"row":0},{"col":4,"row":0}] | [{"col":1,"row":1},{"col":2,"row":1},{"col":3,"row":1},{"col":4,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":1,"row":2},"invested":50,"cooldown":0}] | [{"enemy_id":1,"kind":"soldier","hp":25,"max_hp":25,"position":0,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":25,"max_hp":25,"position":1,"lane":"main"},{"enemy_id":3,"kind":"soldier","hp":25,"max_hp":25,"position":2,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} |

    Then the output is "advanced":
      | tick | mode | chain_hits | enemies |
      | 1 | classic | [] | [{"enemy_id":3,"kind":"soldier","hp":25,"max_hp":25,"position":3,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":15,"max_hp":25,"position":2,"lane":"main"},{"enemy_id":1,"kind":"soldier","hp":25,"max_hp":25,"position":1,"lane":"main"}] |

  Scenario: Time warp drags every enemy back on the fifth tick

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode |
      | ongoing | 100 | 20 | 1 | 4 | 1 | 2 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0},{"col":3,"row":0},{"col":4,"row":0},{"col":5,"row":0},{"col":6,"row":0},{"col":7,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1},{"col":3,"row":1},{"col":4,"row":1},{"col":5,"row":1},{"col":6,"row":1},{"col":7,"row":1}] | [] | [{"enemy_id":1,"kind":"soldier","hp":25,"max_hp":25,"position":5,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | rewind |

    Then the output is "advanced":
      | tick | mode | enemies |
      | 5 | rewind | [{"enemy_id":1,"kind":"soldier","hp":25,"max_hp":25,"position":2,"lane":"main"}] |

  Scenario: Volcano lava erupts over a 2x2 block of the track every sixth tick

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode |
      | ongoing | 100 | 20 | 1 | 5 | 1 | 2 | 20 | 12 | [{"col":1,"row":0},{"col":2,"row":0},{"col":3,"row":0},{"col":4,"row":0}] | [{"col":1,"row":1},{"col":2,"row":1},{"col":3,"row":1},{"col":4,"row":1}] | [] | [{"enemy_id":1,"kind":"soldier","hp":25,"max_hp":25,"position":0,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | lava |

    Then the output is "advanced":
      | tick | mode | lava_cells | enemies |
      | 6 | lava | [{"col":1,"row":0},{"col":2,"row":0},{"col":1,"row":1},{"col":2,"row":1}] | [{"enemy_id":1,"kind":"soldier","hp":5,"max_hp":25,"position":1,"lane":"main"}] |

  Scenario: The singularity chases the pack and swallows whatever it touches

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode | state.well_cell |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 3 | 20 | 12 | [{"col":13,"row":9},{"col":14,"row":9},{"col":15,"row":9},{"col":16,"row":9}] | [{"col":13,"row":10},{"col":14,"row":10},{"col":15,"row":10},{"col":16,"row":10}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":14,"row":8},"invested":50,"cooldown":0}] | [{"enemy_id":1,"kind":"soldier","hp":25,"max_hp":25,"position":0,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":25,"max_hp":25,"position":2,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | well | {"col":13.3,"row":8} |

    Then the output is "advanced":
      | tick | mode | lives | towers | enemies | well_cell |
      | 1 | well | 20 | [] | [{"enemy_id":2,"kind":"soldier","hp":15,"max_hp":25,"position":3,"lane":"passing","drift":-0.8094162356335274,"tug":{"col":-0.20140739778771388,"row":-0.148104895652985}},{"enemy_id":1,"kind":"soldier","hp":25,"max_hp":25,"position":1,"lane":"main","drift":0.34765205826380685,"tug":{"col":-0.14002742002147472,"row":-0.20710461521204565}}] | {"col":13.367066233486984,"row":8.063872603320936} |

  Scenario: The singularity glides and the match advances on the first tick of a fresh match

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode | state.well_cell |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 4 | 20 | 12 | [{"col":0,"row":5},{"col":1,"row":5},{"col":2,"row":5},{"col":3,"row":5},{"col":4,"row":5},{"col":5,"row":5},{"col":6,"row":5},{"col":7,"row":5},{"col":8,"row":5},{"col":9,"row":5},{"col":10,"row":5},{"col":10,"row":6},{"col":10,"row":7},{"col":10,"row":8},{"col":10,"row":9},{"col":10,"row":10},{"col":11,"row":10},{"col":12,"row":10},{"col":13,"row":10},{"col":14,"row":10},{"col":15,"row":10},{"col":16,"row":10},{"col":17,"row":10},{"col":17,"row":9},{"col":17,"row":8},{"col":17,"row":7},{"col":17,"row":6},{"col":18,"row":6},{"col":19,"row":6}] | [{"col":0,"row":4},{"col":1,"row":4},{"col":2,"row":4},{"col":3,"row":4},{"col":4,"row":4},{"col":5,"row":4},{"col":6,"row":4},{"col":7,"row":4},{"col":8,"row":4},{"col":9,"row":4},{"col":10,"row":4},{"col":11,"row":4},{"col":11,"row":5},{"col":11,"row":6},{"col":11,"row":7},{"col":11,"row":8},{"col":11,"row":9},{"col":12,"row":9},{"col":13,"row":9},{"col":14,"row":9},{"col":15,"row":9},{"col":16,"row":9},{"col":16,"row":8},{"col":16,"row":7},{"col":16,"row":6},{"col":16,"row":5},{"col":17,"row":5},{"col":18,"row":5},{"col":19,"row":5}] | [] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":2,"lane":"main"},{"enemy_id":2,"kind":"runner","hp":10,"max_hp":10,"position":1,"lane":"main"},{"enemy_id":3,"kind":"runner","hp":10,"max_hp":10,"position":0,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | well | {"col":13,"row":8} |

    Then the output is "advanced":
      | tick | status | lives | towers | enemies | well_cell |
      | 1 | ongoing | 20 | [] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":4,"lane":"main","drift":0.20194174296852477,"tug":{"col":0.23715929778830083,"row":0.07909151327772193}},{"enemy_id":2,"kind":"runner","hp":10,"max_hp":10,"position":3,"lane":"main","drift":0.17506088511737972,"tug":{"col":0.2347540978421537,"row":0.07044675855527122}},{"enemy_id":3,"kind":"runner","hp":10,"max_hp":10,"position":2,"lane":"main","drift":0.15289460832042395,"tug":{"col":0.20194174296852477,"row":0.05508231707438408}}] | {"col":12.982540573304036,"row":7.995635143326009} |

  Scenario: A lonely room barely pulls the singularity

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode | state.well_cell |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 3 | 20 | 12 | [{"col":0,"row":5},{"col":1,"row":5},{"col":2,"row":5},{"col":3,"row":5},{"col":4,"row":5},{"col":5,"row":5},{"col":6,"row":5},{"col":7,"row":5},{"col":8,"row":5},{"col":9,"row":5},{"col":10,"row":5},{"col":10,"row":6},{"col":10,"row":7},{"col":10,"row":8},{"col":10,"row":9},{"col":10,"row":10},{"col":11,"row":10},{"col":12,"row":10},{"col":13,"row":10},{"col":14,"row":10},{"col":15,"row":10},{"col":16,"row":10},{"col":17,"row":10},{"col":17,"row":9},{"col":17,"row":8},{"col":17,"row":7},{"col":17,"row":6},{"col":18,"row":6},{"col":19,"row":6}] | [{"col":0,"row":4},{"col":1,"row":4},{"col":2,"row":4},{"col":3,"row":4},{"col":4,"row":4},{"col":5,"row":4},{"col":6,"row":4},{"col":7,"row":4},{"col":8,"row":4},{"col":9,"row":4},{"col":10,"row":4},{"col":11,"row":4},{"col":11,"row":5},{"col":11,"row":6},{"col":11,"row":7},{"col":11,"row":8},{"col":11,"row":9},{"col":12,"row":9},{"col":13,"row":9},{"col":14,"row":9},{"col":15,"row":9},{"col":16,"row":9},{"col":16,"row":8},{"col":16,"row":7},{"col":16,"row":6},{"col":16,"row":5},{"col":17,"row":5},{"col":18,"row":5},{"col":19,"row":5}] | [] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":1,"lane":"main"},{"enemy_id":2,"kind":"runner","hp":10,"max_hp":10,"position":0,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | well | {"col":13,"row":8} |

    Then the output is "advanced":
      | tick | lives | enemies | well_cell |
      | 1 | 20 | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":3,"lane":"main","drift":0.17488347512391952,"tug":{"col":0.23448389055359312,"row":0.0703604751279573}},{"enemy_id":2,"kind":"runner","hp":10,"max_hp":10,"position":2,"lane":"main","drift":0.15274897431701667,"tug":{"col":0.20172369214269759,"row":0.05502208196670895}}] | {"col":12.989131219238471,"row":7.997391492617233} |

  Scenario: A crowded room makes the singularity fall several times faster

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode | state.well_cell |
      | ongoing | 100 | 20 | 1 | 0 | 9 | 3 | 20 | 12 | [{"col":0,"row":5},{"col":1,"row":5},{"col":2,"row":5},{"col":3,"row":5},{"col":4,"row":5},{"col":5,"row":5},{"col":6,"row":5},{"col":7,"row":5},{"col":8,"row":5},{"col":9,"row":5},{"col":10,"row":5},{"col":10,"row":6},{"col":10,"row":7},{"col":10,"row":8},{"col":10,"row":9},{"col":10,"row":10},{"col":11,"row":10},{"col":12,"row":10},{"col":13,"row":10},{"col":14,"row":10},{"col":15,"row":10},{"col":16,"row":10},{"col":17,"row":10},{"col":17,"row":9},{"col":17,"row":8},{"col":17,"row":7},{"col":17,"row":6},{"col":18,"row":6},{"col":19,"row":6}] | [{"col":0,"row":4},{"col":1,"row":4},{"col":2,"row":4},{"col":3,"row":4},{"col":4,"row":4},{"col":5,"row":4},{"col":6,"row":4},{"col":7,"row":4},{"col":8,"row":4},{"col":9,"row":4},{"col":10,"row":4},{"col":11,"row":4},{"col":11,"row":5},{"col":11,"row":6},{"col":11,"row":7},{"col":11,"row":8},{"col":11,"row":9},{"col":12,"row":9},{"col":13,"row":9},{"col":14,"row":9},{"col":15,"row":9},{"col":16,"row":9},{"col":16,"row":8},{"col":16,"row":7},{"col":16,"row":6},{"col":16,"row":5},{"col":17,"row":5},{"col":18,"row":5},{"col":19,"row":5}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":0,"row":6},"invested":50,"cooldown":2},{"tower_id":2,"kind":"basic","tier":1,"cell":{"col":1,"row":6},"invested":50,"cooldown":2},{"tower_id":3,"kind":"basic","tier":1,"cell":{"col":2,"row":6},"invested":50,"cooldown":2},{"tower_id":4,"kind":"basic","tier":1,"cell":{"col":0,"row":7},"invested":50,"cooldown":2},{"tower_id":5,"kind":"basic","tier":1,"cell":{"col":1,"row":7},"invested":50,"cooldown":2},{"tower_id":6,"kind":"basic","tier":1,"cell":{"col":2,"row":7},"invested":50,"cooldown":2},{"tower_id":7,"kind":"basic","tier":1,"cell":{"col":3,"row":6},"invested":50,"cooldown":2},{"tower_id":8,"kind":"basic","tier":1,"cell":{"col":3,"row":7},"invested":50,"cooldown":2}] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":1,"lane":"main"},{"enemy_id":2,"kind":"runner","hp":10,"max_hp":10,"position":0,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | well | {"col":13,"row":8} |

    Then the output is "advanced":
      | tick | lives | enemies | well_cell |
      | 1 | 20 | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":3,"lane":"main","drift":0.1762593808688369,"tug":{"col":0.23655876096435327,"row":0.07119118450017312}},{"enemy_id":2,"kind":"runner","hp":10,"max_hp":10,"position":2,"lane":"main","drift":0.1538825482522624,"tug":{"col":0.20340732820161583,"row":0.055616784965795}}] | {"col":12.93575514770664,"row":7.990116176570252} |

  Scenario: The singularity drags an enemy backwards along the lane

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode | state.well_cell |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 2 | 20 | 12 | [{"col":0,"row":5},{"col":1,"row":5},{"col":2,"row":5},{"col":3,"row":5},{"col":4,"row":5},{"col":5,"row":5},{"col":6,"row":5},{"col":7,"row":5},{"col":8,"row":5},{"col":9,"row":5},{"col":10,"row":5},{"col":10,"row":6},{"col":10,"row":7},{"col":10,"row":8},{"col":10,"row":9},{"col":10,"row":10},{"col":11,"row":10},{"col":12,"row":10},{"col":13,"row":10},{"col":14,"row":10},{"col":15,"row":10},{"col":16,"row":10},{"col":17,"row":10},{"col":17,"row":9},{"col":17,"row":8},{"col":17,"row":7},{"col":17,"row":6},{"col":18,"row":6},{"col":19,"row":6}] | [{"col":0,"row":4},{"col":1,"row":4},{"col":2,"row":4},{"col":3,"row":4},{"col":4,"row":4},{"col":5,"row":4},{"col":6,"row":4},{"col":7,"row":4},{"col":8,"row":4},{"col":9,"row":4},{"col":10,"row":4},{"col":11,"row":4},{"col":11,"row":5},{"col":11,"row":6},{"col":11,"row":7},{"col":11,"row":8},{"col":11,"row":9},{"col":12,"row":9},{"col":13,"row":9},{"col":14,"row":9},{"col":15,"row":9},{"col":16,"row":9},{"col":16,"row":8},{"col":16,"row":7},{"col":16,"row":6},{"col":16,"row":5},{"col":17,"row":5},{"col":18,"row":5},{"col":19,"row":5}] | [] | [{"enemy_id":1,"kind":"soldier","hp":25,"max_hp":25,"position":16,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | well | {"col":8,"row":10} |

    Then the output is "advanced":
      | tick | lives | enemies | well_cell |
      | 1 | 20 | [{"enemy_id":1,"kind":"soldier","hp":25,"max_hp":25,"position":16,"lane":"main","drift":-0.18614939952668186,"tug":{"col":-0.25,"row":0}}] | {"col":8.03928371006592,"row":10} |

  Scenario: A pull carried from the previous tick drags a soldier backwards a whole cell

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode | state.well_cell | state.well_velocity |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 2 | 20 | 12 | [{"col":0,"row":5},{"col":1,"row":5},{"col":2,"row":5},{"col":3,"row":5},{"col":4,"row":5},{"col":5,"row":5},{"col":6,"row":5},{"col":7,"row":5},{"col":8,"row":5},{"col":9,"row":5},{"col":10,"row":5},{"col":10,"row":6},{"col":10,"row":7},{"col":10,"row":8},{"col":10,"row":9},{"col":10,"row":10},{"col":11,"row":10},{"col":12,"row":10},{"col":13,"row":10},{"col":14,"row":10},{"col":15,"row":10},{"col":16,"row":10},{"col":17,"row":10},{"col":17,"row":9},{"col":17,"row":8},{"col":17,"row":7},{"col":17,"row":6},{"col":18,"row":6},{"col":19,"row":6}] | [{"col":0,"row":4},{"col":1,"row":4},{"col":2,"row":4},{"col":3,"row":4},{"col":4,"row":4},{"col":5,"row":4},{"col":6,"row":4},{"col":7,"row":4},{"col":8,"row":4},{"col":9,"row":4},{"col":10,"row":4},{"col":11,"row":4},{"col":11,"row":5},{"col":11,"row":6},{"col":11,"row":7},{"col":11,"row":8},{"col":11,"row":9},{"col":12,"row":9},{"col":13,"row":9},{"col":14,"row":9},{"col":15,"row":9},{"col":16,"row":9},{"col":16,"row":8},{"col":16,"row":7},{"col":16,"row":6},{"col":16,"row":5},{"col":17,"row":5},{"col":18,"row":5},{"col":19,"row":5}] | [] | [{"enemy_id":1,"kind":"soldier","hp":25,"max_hp":25,"position":16,"lane":"main","drift":-1.1}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | well | {"col":7,"row":10} | {"col":0,"row":0} |

    Then the output is "advanced":
      | tick | lives | enemies | well_cell |
      | 1 | 20 | [{"enemy_id":1,"kind":"soldier","hp":25,"max_hp":25,"position":15,"lane":"main","drift":0,"tug":{"col":-0.25,"row":0}}] | {"col":7.032,"row":10} |

  Scenario: The hole carries its momentum past the centre of mass instead of snapping to it

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode | state.well_cell | state.well_velocity |
      | ongoing | 100 | 20 | 1 | 0 | 2 | 2 | 20 | 12 | [{"col":0,"row":5},{"col":1,"row":5},{"col":2,"row":5},{"col":3,"row":5},{"col":4,"row":5},{"col":5,"row":5},{"col":6,"row":5},{"col":7,"row":5},{"col":8,"row":5},{"col":9,"row":5},{"col":10,"row":5},{"col":10,"row":6},{"col":10,"row":7},{"col":10,"row":8},{"col":10,"row":9},{"col":10,"row":10},{"col":11,"row":10},{"col":12,"row":10},{"col":13,"row":10},{"col":14,"row":10},{"col":15,"row":10},{"col":16,"row":10},{"col":17,"row":10},{"col":17,"row":9},{"col":17,"row":8},{"col":17,"row":7},{"col":17,"row":6},{"col":18,"row":6},{"col":19,"row":6}] | [{"col":0,"row":4},{"col":1,"row":4},{"col":2,"row":4},{"col":3,"row":4},{"col":4,"row":4},{"col":5,"row":4},{"col":6,"row":4},{"col":7,"row":4},{"col":8,"row":4},{"col":9,"row":4},{"col":10,"row":4},{"col":11,"row":4},{"col":11,"row":5},{"col":11,"row":6},{"col":11,"row":7},{"col":11,"row":8},{"col":11,"row":9},{"col":12,"row":9},{"col":13,"row":9},{"col":14,"row":9},{"col":15,"row":9},{"col":16,"row":9},{"col":16,"row":8},{"col":16,"row":7},{"col":16,"row":6},{"col":16,"row":5},{"col":17,"row":5},{"col":18,"row":5},{"col":19,"row":5}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":16,"row":8},"invested":50,"cooldown":2}] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":0,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | well | {"col":13,"row":8} | {"col":1.2,"row":0} |

    Then the output is "advanced":
      | tick | lives | towers | enemies | well_cell | well_velocity |
      | 1 | 20 | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":16,"row":8},"invested":50,"cooldown":1}] | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":2,"lane":"main","drift":0.13671615474229737,"tug":{"col":0.17831927567262296,"row":0.044921425667948996}}] | {"col":13.854181804218626,"row":7.986254541265588} | {"col":0.8541818042186262,"row":-0.013745458734412132} |

  Scenario: An enemy record is rejected when the carried pull is below the floor

    When I check a "enemy_record" with:
      | enemy_id | kind | hp | max_hp | position | lane | drift |
      | 1 | runner | 10 | 10 | 0 | main | -4.5 |

    Then the value is rejected by "minimum" of "pull_amount"

  Scenario: An enemy record is rejected when the carried pull is above the ceiling

    When I check a "enemy_record" with:
      | enemy_id | kind | hp | max_hp | position | lane | drift |
      | 1 | runner | 10 | 10 | 0 | main | 4.5 |

    Then the value is rejected by "maximum" of "pull_amount"

  Scenario: A new wave spawns without breaking the singularity pull

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode | state.well_cell |
      | ongoing | 100 | 20 | 1 | 9 | 1 | 1 | 20 | 12 | [{"col":0,"row":5},{"col":1,"row":5},{"col":2,"row":5},{"col":3,"row":5},{"col":4,"row":5},{"col":5,"row":5},{"col":6,"row":5},{"col":7,"row":5},{"col":8,"row":5},{"col":9,"row":5},{"col":10,"row":5},{"col":10,"row":6},{"col":10,"row":7},{"col":10,"row":8},{"col":10,"row":9},{"col":10,"row":10},{"col":11,"row":10},{"col":12,"row":10},{"col":13,"row":10},{"col":14,"row":10},{"col":15,"row":10},{"col":16,"row":10},{"col":17,"row":10},{"col":17,"row":9},{"col":17,"row":8},{"col":17,"row":7},{"col":17,"row":6},{"col":18,"row":6},{"col":19,"row":6}] | [{"col":0,"row":4},{"col":1,"row":4},{"col":2,"row":4},{"col":3,"row":4},{"col":4,"row":4},{"col":5,"row":4},{"col":6,"row":4},{"col":7,"row":4},{"col":8,"row":4},{"col":9,"row":4},{"col":10,"row":4},{"col":11,"row":4},{"col":11,"row":5},{"col":11,"row":6},{"col":11,"row":7},{"col":11,"row":8},{"col":11,"row":9},{"col":12,"row":9},{"col":13,"row":9},{"col":14,"row":9},{"col":15,"row":9},{"col":16,"row":9},{"col":16,"row":8},{"col":16,"row":7},{"col":16,"row":6},{"col":16,"row":5},{"col":17,"row":5},{"col":18,"row":5},{"col":19,"row":5}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | well | {"col":13,"row":8} |

    Then the output is "advanced":
      | tick | wave | lives | enemies | well_cell |
      | 10 | 2 | 20 | [{"enemy_id":1,"kind":"runner","hp":10,"max_hp":10,"position":3,"lane":"main"},{"enemy_id":2,"kind":"soldier","hp":25,"max_hp":25,"position":2,"lane":"main"},{"enemy_id":3,"kind":"runner","hp":10,"max_hp":10,"position":1,"lane":"main"},{"enemy_id":4,"kind":"soldier","hp":25,"max_hp":25,"position":0,"lane":"main"}] | {"col":13,"row":8} |

  Scenario: Placing a tower keeps the mode of the match

    When I run "place_tower" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode | tower_type | cell.col | cell.row |
      | ongoing | 100 | 20 | 1 | 0 | 1 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | chain | basic | 2 | 2 |

    Then the output is "placed":
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode | tower_id |
      | ongoing | 50 | 20 | 1 | 0 | 2 | 1 | 20 | 12 | [{"col":0,"row":0},{"col":1,"row":0},{"col":2,"row":0}] | [{"col":0,"row":1},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":2,"row":2},"invested":50,"cooldown":0}] | [] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | chain | 1 |

  Scenario: Lava beside a tower scorches it quiet for three extra ticks

    When I run "advance_match" with:
      | state.status | state.gold | state.lives | state.wave | state.tick | state.next_tower_id | state.next_enemy_id | state.cols | state.rows | state.path | state.passing_lane | state.towers | state.enemies | state.tower_specs | state.enemy_specs | state.mode |
      | ongoing | 100 | 20 | 1 | 5 | 2 | 2 | 20 | 12 | [{"col":1,"row":0},{"col":2,"row":0},{"col":3,"row":0},{"col":4,"row":0}] | [{"col":1,"row":1},{"col":2,"row":1},{"col":3,"row":1},{"col":4,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":0,"row":1},"invested":50,"cooldown":2}] | [{"enemy_id":1,"kind":"tank","hp":60,"max_hp":60,"position":0,"lane":"main"}] | {"basic":{"cost":50,"tier_cost_2":60,"tier_cost_3":80,"damage":10,"range":3,"rate":2},"sniper":{"cost":100,"tier_cost_2":120,"tier_cost_3":160,"damage":25,"range":5,"rate":3},"splash":{"cost":85,"tier_cost_2":105,"tier_cost_3":140,"damage":12,"range":3,"rate":2}} | {"runner":{"hp":10,"speed":2,"reward":8},"soldier":{"hp":25,"speed":1,"reward":12},"tank":{"hp":60,"speed":1,"reward":25}} | lava |

    Then the output is "advanced":
      | tick | mode | lava_cells | towers | enemies |
      | 6 | lava | [{"col":1,"row":0},{"col":2,"row":0},{"col":1,"row":1},{"col":2,"row":1}] | [{"tower_id":1,"kind":"basic","tier":1,"cell":{"col":0,"row":1},"invested":50,"cooldown":4}] | [{"enemy_id":1,"kind":"tank","hp":40,"max_hp":60,"position":1,"lane":"main"}] |
