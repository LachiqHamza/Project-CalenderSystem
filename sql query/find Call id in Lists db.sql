DECLARE @CallID NVARCHAR(50) = '4319890'; 
DECLARE @sql NVARCHAR(MAX) = '';

SELECT @sql = @sql + '
SELECT 
    ''' + s.name + '.' + t.name + ''' AS TableName,
    *
FROM ' + QUOTENAME(s.name) + '.' + QUOTENAME(t.name) + '
WHERE TRY_CAST(CallID AS NVARCHAR(50)) = @CallID
UNION ALL
'
FROM sys.tables t
JOIN sys.schemas s ON t.schema_id = s.schema_id
JOIN sys.columns c ON c.object_id = t.object_id
WHERE c.name = 'CallID';

-- remove last UNION ALL
SET @sql = LEFT(@sql, LEN(@sql) - 10);

EXEC sp_executesql
    @sql,
    N'@CallID NVARCHAR(50)',
    @CallID;
