@use('App\Mail\Theme')
@aware(['format' => 'html'])
@if ($format !== 'text')
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="m-rule" style="padding-top:12px;border-bottom:1px solid {{ Theme::BORDER }};font-size:0;line-height:0;">&nbsp;</td></tr><tr><td height="20" style="height:20px;font-size:0;line-height:0;">&nbsp;</td></tr></table>
@endif
