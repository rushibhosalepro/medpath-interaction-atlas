MERGE (l:MedList {id: $listId})
WITH l
UNWIND $ids AS id
MATCH (d:Drug {id: id})
MERGE (l)-[:TAKES]->(d)
RETURN count(d) AS linkedCount