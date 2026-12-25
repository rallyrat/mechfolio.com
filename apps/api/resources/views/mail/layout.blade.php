{{-- Mail apps ignore stylesheets, so every style is inline. Colours are the light theme in DESIGN.md. --}}
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>@yield('heading')</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F5F6;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F4F5F6;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;font-family:'Hanken Grotesk',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:24px;color:#15171A;">
<tr><td style="padding:0 4px 16px;font-size:18px;line-height:24px;font-weight:700;">@yield('sender')</td></tr>
<tr><td style="background-color:#FFFFFF;border:1px solid #DEE1E5;border-radius:10px;padding:28px 24px;">
<h1 style="margin:0 0 16px;font-size:24px;line-height:30px;font-weight:700;color:#15171A;">@yield('heading')</h1>
@yield('body')
</td></tr>
<tr><td style="padding:16px 4px 0;font-size:14px;line-height:20px;color:#525861;">@yield('footer')</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
