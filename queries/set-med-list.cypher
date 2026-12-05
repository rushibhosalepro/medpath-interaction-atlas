MATCH (l:MedList {id: $listId})-[r:TAKES]->()
DELETE r