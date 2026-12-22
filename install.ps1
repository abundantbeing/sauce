param(
  [string[]]$Targets = @('claude', 'codex', 'hermes'),
  [string[]]$Only = @(),
  [string]$Dest = '',
  [switch]$List,
  [switch]$Uninstall,
  [switch]$Help
)
$ErrorActionPreference = 'Stop'
if ($Help) {
  @'
Link the Sauce skills into your agents' skill folders (Windows). Links, not copies:
a `git pull` here updates every installed skill in place. Junctions need no admin rights.

  ./install.ps1                         Claude Code, Codex and Hermes (the ones that exist)
  ./install.ps1 -Targets claude         only Claude Code (claude, codex, hermes, agents);
                                        a folder you name is made if it is missing
  ./install.ps1 -Targets agents         the shared ~/.agents/skills folder
  ./install.ps1 -Only sauce,sauce-styles
  ./install.ps1 -Dest D:\tmp\skills     any folder
  ./install.ps1 -List
  ./install.ps1 -Uninstall

It says what it linked and where. It ends with an error when nothing was linked.
'@
  return
}
function Split-List($values) { @($values | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ }) }
function Stop-Install([string[]]$lines, [int]$code) {
  foreach ($line in $lines) { [Console]::Error.WriteLine($line) }
  exit $code
}
function Get-Steps([string]$a, [string]$b) {
  $row = @(0..$b.Length)
  for ($i = 1; $i -le $a.Length; $i++) {
    $next = @($i)
    for ($j = 1; $j -le $b.Length; $j++) {
      $swap = $row[$j - 1]
      if ($a[$i - 1] -ne $b[$j - 1]) { $swap++ }
      $next += [Math]::Min([Math]::Min($row[$j] + 1, $next[$j - 1] + 1), $swap)
    }
    $row = $next
  }
  $row[$b.Length]
}
$picked = $PSBoundParameters.ContainsKey('Targets')
$Targets = @(Split-List $Targets)
$Only = @(Split-List $Only)
$repo = Split-Path -Parent $MyInvocation.MyCommand.Path
$skillsDir = Join-Path $repo 'skills'
$homeDir = $env:USERPROFILE
$known = @{
  claude = Join-Path $(if ($env:CLAUDE_CONFIG_DIR) { $env:CLAUDE_CONFIG_DIR } else { Join-Path $homeDir '.claude' }) 'skills'
  codex  = Join-Path $(if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $homeDir '.codex' }) 'skills'
  hermes = Join-Path $(if ($env:HERMES_HOME) { $env:HERMES_HOME } else { Join-Path $homeDir '.hermes' }) 'skills'
  agents = Join-Path $homeDir '.agents\skills'
}
$skills = @(Get-ChildItem $skillsDir -Directory | Where-Object { Test-Path (Join-Path $_.FullName 'SKILL.md') })
foreach ($name in $Only) {
  if (@($skills | Where-Object { $_.Name -eq $name }).Count) { continue }
  $closest = $skills | Sort-Object { [Math]::Min((Get-Steps $name $_.Name), (Get-Steps $name ($_.Name -replace '^sauce-', ''))) } | Select-Object -First 1
  Stop-Install @("There is no skill called '$name'. Did you mean $($closest.Name)?", 'Nothing was linked. ./install.ps1 -List shows all of them.') 2
}
if ($Only.Count) { $skills = @($skills | Where-Object { $Only -contains $_.Name }) }

if ($List) {
  foreach ($s in $skills) {
    $desc = (Select-String -Path (Join-Path $s.FullName 'SKILL.md') -Pattern '^description:' | Select-Object -First 1).Line -replace '^description:\s*', ''
    '{0,-18} {1}' -f $s.Name, ($desc.Substring(0, [Math]::Min(90, $desc.Length)))
  }
  return
}

function Get-LinkTarget($path) {
  $item = Get-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue
  if ($item -and $item.LinkType) { return [string]($item.Target | Select-Object -First 1) }
  return $null
}

$folders = @()
$looked = @()
if ($Dest) { $folders = @($Dest) } else {
  foreach ($name in $Targets) {
    if (-not $known.ContainsKey($name)) { Stop-Install @("There is no target called '$name'. Use claude, codex, hermes, agents, or -Dest <folder>.") 2 }
    $parent = Split-Path -Parent $known[$name]
    if (-not $Uninstall -and -not $picked -and -not (Test-Path $parent)) { $looked += $parent } else { $folders += $known[$name] }
  }
}
if (-not $folders.Count) {
  $lines = @('Nothing was linked: no agent folder was found.') + @($looked | ForEach-Object { "  looked for $_" }) + @(
    'Choose one:',
    '  ./install.ps1 -Targets claude         makes the folder for that agent (claude, codex, hermes, agents)',
    '  ./install.ps1 -Dest <folder>          any skills folder'
  )
  Stop-Install $lines 1
}

$total = 0
foreach ($folder in $folders) {
  $count = 0
  foreach ($s in $skills) {
    $link = Join-Path $folder $s.Name
    $target = Get-LinkTarget $link
    $ours = $target -and ($target -like "$skillsDir*")
    if ($Uninstall) {
      if ($ours) {
        (Get-Item -LiteralPath $link -Force).Delete()
        Write-Host "removed  $link"
        $count++
      }
      continue
    }
    if ($ours) { (Get-Item -LiteralPath $link -Force).Delete() }
    elseif ($target) { Write-Host "skip     $link (links somewhere else; remove it first)"; continue }
    elseif (Test-Path -LiteralPath $link) { Write-Host "skip     $link (a real folder is there; move it aside first)"; continue }
    if (-not (Test-Path $folder)) { New-Item -ItemType Directory -Path $folder -Force | Out-Null }
    New-Item -ItemType Junction -Path $link -Target $s.FullName | Out-Null
    Write-Host "linked   $link"
    $count++
  }
  $total += $count
  if (-not $Uninstall -and $count) { Write-Host "$count of $($skills.Count) skills are linked in $folder" }
}

if ($Uninstall) {
  if ($total) { Write-Host "Removed $total links. The skills themselves are still in $skillsDir" }
  else { Write-Host 'Nothing to remove: no link here points at this copy of Sauce.' }
  return
}
if (-not $total) {
  Stop-Install @('Nothing was linked: every place was taken (see the lines above). Move those aside and run this again, or choose another folder with -Dest <folder>.') 1
}
Write-Host "`nDone. Start a new agent session to load the skills."
