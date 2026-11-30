param(
  [string]$EndpointUrl = $(if ($env:LOCALSTACK_PORT) { "http://localhost:$($env:LOCALSTACK_PORT)" } else { 'http://localhost:14566' }),
  [string]$BucketName = 'logitrack-express-react-artifacts',
  [string]$Region = 'eu-west-1',
  [string]$ContainerName = 'logitrack-react-localstack',
  [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'

Write-Host "1/4 Verificando salud de LocalStack en $EndpointUrl ..."
$health = Invoke-RestMethod -Uri "$EndpointUrl/_localstack/health" -Method Get
Write-Host "LocalStack activo. Servicio S3: $($health.services.s3)"

if (-not $SkipBuild) {
  Write-Host '2/4 Compilando bundle de producción hacia ./dist ...'
  npm run build
}

if (-not (Test-Path './dist/index.html')) {
  throw 'No se encontró ./dist/index.html. Ejecuta npm run build primero.'
}

$env:AWS_ACCESS_KEY_ID = 'test'
$env:AWS_SECRET_ACCESS_KEY = 'test'
$env:AWS_DEFAULT_REGION = $Region

$hasAwsCli = $null -ne (Get-Command aws -ErrorAction SilentlyContinue)

if ($hasAwsCli) {
  Write-Host "3/4 Publicando ./dist en s3://$BucketName mediante AWS CLI local ..."
  $bucketExists = $true
  try {
    aws --endpoint-url=$EndpointUrl s3api head-bucket --bucket $BucketName 2>$null | Out-Null
  } catch {
    $bucketExists = $false
  }

  if (-not $bucketExists) {
    aws --endpoint-url=$EndpointUrl s3 mb "s3://$BucketName"
  }

  aws --endpoint-url=$EndpointUrl s3 website "s3://$BucketName" --index-document index.html --error-document index.html
  aws --endpoint-url=$EndpointUrl s3 sync ./dist "s3://$BucketName" --delete

  Write-Host "4/4 Contenido verificado en s3://${BucketName}:"
  aws --endpoint-url=$EndpointUrl s3 ls "s3://$BucketName/"
} else {
  Write-Host "3/4 AWS CLI no detectado en el host; publicando via awslocal dentro de $ContainerName ..."
  docker exec $ContainerName sh -c "rm -rf /tmp/dist && mkdir -p /tmp/dist"
  docker cp ./dist/. "${ContainerName}:/tmp/dist"
  docker exec $ContainerName sh -c "awslocal s3 mb s3://$BucketName || true"
  docker exec $ContainerName awslocal s3 website "s3://$BucketName" --index-document index.html --error-document index.html
  docker exec $ContainerName awslocal s3 sync /tmp/dist "s3://$BucketName" --delete

  Write-Host "4/4 Contenido verificado en s3://${BucketName}:"
  docker exec $ContainerName awslocal s3 ls "s3://$BucketName/"
}

Write-Host ''
Write-Host "Despliegue estático en LocalStack completado: $EndpointUrl/$BucketName/index.html"
