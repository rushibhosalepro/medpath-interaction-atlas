MATCH (target:Drug {id: $targetId})-[:IN_CLASS]->(class:AtcClass)
      <-[:IN_CLASS]-(alternative:Drug)
WHERE alternative.id <> target.id
  AND NOT EXISTS {
    MATCH (alternative)-[:SUBSTRATE_OF]->(e:Enzyme)
    WHERE e.name IN $blockedEnzymes
  }
RETURN alternative.id AS id, alternative.name AS name,
       class.code AS atcCode, class.name AS atcName
ORDER BY name
LIMIT 3