GAME NAME: ASHTA CHAMMA
TYPE : MULTI PLAYER
NUMBER OF PLAYERS RANGES FROM 2-4 AND EACH PLAYER HAVE 4 PIECES

- at the start of the game there is a button to select the number of players.
  1.process of creating ashta chamma board with 5x5 grid.
- safe boxes are (0,2) (1,1) (1,3) (2,0) (2,4) (3,1) (3,3) (4,2) these boxes are marked with star marks and remaining boxes are normal means un safe boxes and these are empty boxes.

2. creating a dice with numbers(1,2,3,4,8)
   - here in this board has 4 home boxes are available and i clearly explain the one player point of view, think first player home box is (0,2) and second player home is (2,0) and third player home box is (4,2) and fouth player home box is (2,4) and unfortunately you can think any player home box is (0,2) and next player home is (2,0) and next player home box is (4,2) and next player home box is (2,4) means you can transpose the grid as per the player.
   - any player, 4 pieces can enter the board only dice can roll 4 or 8.
   - if a player can roll 4 then that player as to chance to roll the dice once more.else next player can roll.
   - here you can i think your are expect in game developing :
   - each player as 4 pieces can i declare the movement of one piece,it can move anti clockwise and spiral way start at (0,2)(0,1)(0,0)(1,0)(2,0)(3,0)(4,0)(4,1)(4,2)(4,3)(4,4)(3,4)(2,4)(1,4)(0,4)(0,3)(1,3)(2,3)(3,3)(3,2)(3,1)(2,1)(1,1)(1,2)(2,2).
   - KILLING OPPONENT'S: if your piece lands on a box occupied by an opponent's piece,the opponent's piece returns to the outside of the board ,safe boxes protect pieces from being killed.
     - the captured(killed) piece is sent back to the outside the board,to bring that piece back into the game the player must usually roll a 4 again and start moving on the board onc more.
   - here i can divide the movement into two stages:
   - in stage1 the move is (0,2)(0,1)(0,0)(1,0)(2,0)(3,0)(4,0)(4,1)(4,2)(4,3)(4,4)(3,4)(2,4)(1,4)(0,4)(0,3).
   - in stage2 the move is (1,3)(2,3)(3,3)(3,2)(3,1)(2,1)(1,1)(1,2)(2,2).
   - total move is combination of stage1 and stage2 but in stage1 we can perform one task then only any piece can enter into stage2.The task is kill atleast one opponent piece, if first player piece lands on box occupied by an opponent's piece(the piece may be second or third or fourth player's piece),the opponent's piece returns to the outside of the board and safe boxes protect pieces from being captured(killed) then only first player pieces(not only one piece of first player,4 pieces are available to enter stage2)are available to enter the stage2 and these task is performed only on stage1.
   - else no capturing(killing) occurs then first player piece moves according to roll the dice these piece moves around stage1 means it reach (0,3)(last box of the stage1) then again it move(0,2)(0,1)(0,0)(1,0)(2,0)(3,0)(4,0)(4,1)(4,2)(4,3)(4,4)(3,4)(2,4)(1,4)(0,4)(0,3) repeat this cycle until it does.
   - after completing the above process then the piece moves to stage2.
   - here target box is (2,2).
   - if any player whose 4 pieces are reached the target then that player is the winner.
3. how this game ui look:
   - board is placed at the center of the application.
   - some main rules are located at the left bottom of the application.
   - first player 4 pieces are in blue color and second player 4 pieces are in red color and third player 4 pieces are in green color and fouth player 4 pieces are in yellow color and these details are located at the right up side board as well as application.
   - create dynamic dice with 5 values and it is located at the left up side the board as well as application.
4. in above information i have explain the one player one piece point of view you have think for every player is same as well means you have to transpose the index's and direction as to.
