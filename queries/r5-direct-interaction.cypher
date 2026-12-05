MATCH (l:MedList {id: $listId})-[:TAKES]->(a:Drug)-[i:INTERACTS_WITH]-(b:Drug)
      <-[:TAKES]-(l)
WHERE a.id < b.id
RETURN 'R5' AS rule, a.id AS perpetratorId, a.name AS perpetrator,
       b.id AS victimId, b.name AS victim, i.level AS level,
       i.source AS source, i.sourceUrl AS sourceUrl,
       CASE i.level WHEN 'Major' THEN 3
                    WHEN 'Moderate' THEN 2
                    WHEN 'Minor' THEN 1
                    ELSE 0 END AS score,
       CASE i.level WHEN 'Major' THEN 'high'
                    WHEN 'Moderate' THEN 'moderate'
                    WHEN 'Minor' THEN 'low'
                    ELSE 'unrated' END AS severity,
       [a.name, b.name] AS path
ORDER BY score DESC, perpetrator, victim