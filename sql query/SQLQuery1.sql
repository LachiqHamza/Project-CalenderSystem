CREATE TABLE #Results (
    DatabaseName SYSNAME,
    SchemaName SYSNAME,
    TableName SYSNAME,
    ColumnName SYSNAME,
    DataType SYSNAME
);

DECLARE @sql NVARCHAR(MAX) = N'';

SELECT @sql = @sql + '
INSERT INTO #Results
SELECT
    ''' + name + ''' AS DatabaseName,
    s.name AS SchemaName,
    t.name AS TableName,
    c.name AS ColumnName,
    ty.name AS DataType
FROM ' + QUOTENAME(name) + '.sys.columns c
JOIN ' + QUOTENAME(name) + '.sys.tables t ON c.object_id = t.object_id
JOIN ' + QUOTENAME(name) + '.sys.schemas s ON t.schema_id = s.schema_id
JOIN ' + QUOTENAME(name) + '.sys.types ty ON c.user_type_id = ty.user_type_id
WHERE c.name = ''CallId'';
'
FROM sys.databases
WHERE name IN ('Statistics', 'Cca', 'Lists', 'Surveys');

EXEC sp_executesql @sql;

SELECT *
FROM #Results
ORDER BY DatabaseName, SchemaName, TableName;

DROP TABLE #Results;
