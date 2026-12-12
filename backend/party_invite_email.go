package main

import (
	"bytes"
	"context"
	"fmt"
	"html"
	"image"
	_ "image/gif"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"math"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"sync"
	"time"
)

const partyInviteMediaWidth = 568

var partyMediaSizeCache sync.Map

const partyVenueAddress = "1116 Rosepine Dr, Cary, NC 27519"
const partyInviteTimeLocation = "America/New_York"

type partyInviteCTA struct {
	Label string
	URL   string
}

func partyRouteSlug(party Party) string {
	slug := strings.ToLower(strings.TrimSpace(party.Label))
	slug = strings.ReplaceAll(slug, "'", "")
	slug = strings.ReplaceAll(slug, "\"", "")
	slug = regexp.MustCompile(`[^a-z0-9]+`).ReplaceAllString(slug, "-")
	slug = strings.Trim(slug, "-")
	if slug == "" {
		return fmt.Sprintf("party-%d", party.ID)
	}
	return slug
}

func partyDetailURL(party Party) string {
	return appBaseURL() + "/parties/" + url.PathEscape(partyRouteSlug(party))
}

func partyRsvpURL(party Party) string {
	values := url.Values{}
	values.Set("rsvp", "1")
	return partyDetailURL(party) + "?" + values.Encode()
}

func partySignupURL(email string) string {
	values := url.Values{}
	values.Set("mode", "signup")
	if strings.TrimSpace(email) != "" {
		values.Set("email", strings.TrimSpace(email))
	}
	return appBaseURL() + "/?" + values.Encode()
}

func partyInviteLocation() *time.Location {
	location, err := time.LoadLocation(partyInviteTimeLocation)
	if err != nil {
		return time.FixedZone("EST", -5*60*60)
	}
	return location
}

func formatPartyInviteWhen(date time.Time) string {
	return date.In(partyInviteLocation()).Format("Monday, January 2, 2006 at 3:04 PM")
}

func partyInviteBirthdayBlock(people []partyBirthdayPerson, partyDate time.Time, accent, primaryBorderSoft string) (string, string) {
	if len(people) == 0 {
		return "", ""
	}

	monthName := partyMonthName(partyDate)
	var rows strings.Builder
	var textLines []string
	for _, person := range people {
		dayLabel := fmt.Sprintf("%s %d", monthName, person.Day)
		rows.WriteString(fmt.Sprintf(`
          <tr>
            <td style="padding:6px 0;color:#f8ecee;font-size:15px;line-height:1.45;">%s</td>
            <td style="padding:6px 0;color:%s;font-size:13px;line-height:1.45;text-align:right;white-space:nowrap;">%s</td>
          </tr>`, html.EscapeString(person.Name), html.EscapeString(accent), html.EscapeString(dayLabel)))
		textLines = append(textLines, fmt.Sprintf("- %s (%s)", person.Name, dayLabel))
	}

	htmlBlock := fmt.Sprintf(`
        <div style="margin:22px 0 0;border:1px solid %s;border-radius:14px;background:rgba(3,3,3,.22);padding:14px 16px;text-align:left;">
          <p style="margin:0 0 10px;color:%s;font-size:11px;letter-spacing:.14em;text-transform:uppercase;">Birthdays in %s</p>
          <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
            %s
          </table>
        </div>`, primaryBorderSoft, html.EscapeString(accent), html.EscapeString(monthName), rows.String())

	textBlock := fmt.Sprintf("Birthdays in %s:\n%s", monthName, strings.Join(textLines, "\n"))
	return htmlBlock, textBlock
}

func partyInviteMediaBlock(party Party, borderColor string) string {
	mediaURL := strings.TrimSpace(party.MediaURL)
	if mediaURL == "" {
		return ""
	}
	escapedURL := html.EscapeString(mediaURL)
	escapedBorder := html.EscapeString(borderColor)
	if party.MediaCropWidth <= 0 || party.MediaCropHeight <= 0 {
		return fmt.Sprintf(`
        <div style="margin:24px 0 0;overflow:hidden;border:1px solid %s;border-radius:16px;background:rgba(3,3,3,.35);">
          <img src="%s" alt="" width="568" style="display:block;width:100%%;max-height:320px;object-fit:cover;border:0;" />
        </div>`, escapedBorder, escapedURL)
	}

	naturalW, naturalH, ok := partyMediaPixelSize(mediaURL)
	if !ok {
		return fmt.Sprintf(`
        <div style="margin:24px 0 0;overflow:hidden;border:1px solid %s;border-radius:16px;background:rgba(3,3,3,.35);">
          <img src="%s" alt="" width="568" style="display:block;width:100%%;height:auto;border:0;" />
        </div>`, escapedBorder, escapedURL)
	}

	cropW := clampInt(party.MediaCropWidth, 5, 100)
	cropH := clampInt(party.MediaCropHeight, 5, 100)
	cropX := clampInt(party.MediaPosX, 0, 100-cropW)
	cropY := clampInt(party.MediaPosY, 0, 100-cropH)
	imgW, imgH, marginLeft, marginTop, windowH := partyInviteCropPixels(naturalW, naturalH, cropX, cropY, cropW, cropH, partyInviteMediaWidth)

	return fmt.Sprintf(`
        <table role="presentation" width="%d" cellpadding="0" cellspacing="0" style="margin:24px 0 0;border-collapse:collapse;width:%dpx;max-width:100%%;">
          <tr>
            <td height="%d" valign="top" style="height:%dpx;max-height:%dpx;overflow:hidden;line-height:0;font-size:0;padding:0;border:1px solid %s;border-radius:16px;background:rgba(3,3,3,.35);">
              <img src="%s" alt="" width="%d" height="%d" style="display:block;border:0;width:%dpx;height:%dpx;max-width:none;margin:%dpx 0 0 %dpx;" />
            </td>
          </tr>
        </table>`,
		partyInviteMediaWidth,
		partyInviteMediaWidth,
		windowH,
		windowH,
		windowH,
		escapedBorder,
		escapedURL,
		imgW,
		imgH,
		imgW,
		imgH,
		marginTop,
		marginLeft,
	)
}

func partyInviteCropPixels(naturalW, naturalH, cropX, cropY, cropW, cropH, displayW int) (imgW, imgH, marginLeft, marginTop, windowH int) {
	cropPxW := float64(naturalW) * float64(cropW) / 100
	cropPxH := float64(naturalH) * float64(cropH) / 100
	if cropPxW < 1 {
		cropPxW = 1
	}
	scale := float64(displayW) / cropPxW
	imgW = int(math.Round(float64(naturalW) * scale))
	imgH = int(math.Round(float64(naturalH) * scale))
	marginLeft = -int(math.Round(float64(naturalW) * float64(cropX) / 100 * scale))
	marginTop = -int(math.Round(float64(naturalH) * float64(cropY) / 100 * scale))
	windowH = int(math.Round(cropPxH * scale))
	if imgW < 1 {
		imgW = 1
	}
	if imgH < 1 {
		imgH = 1
	}
	if windowH < 1 {
		windowH = 1
	}
	return imgW, imgH, marginLeft, marginTop, windowH
}

func partyMediaPixelSize(mediaURL string) (int, int, bool) {
	if cached, ok := partyMediaSizeCache.Load(mediaURL); ok {
		size := cached.([2]int)
		return size[0], size[1], size[0] > 0 && size[1] > 0
	}

	absoluteURL := mediaURL
	if strings.HasPrefix(mediaURL, "/") {
		absoluteURL = appBaseURL() + mediaURL
	}
	ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, absoluteURL, nil)
	if err != nil {
		return 0, 0, false
	}
	req.Header.Set("Accept", "image/*,*/*")
	client := &http.Client{Timeout: 8 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return 0, 0, false
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return 0, 0, false
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return 0, 0, false
	}
	if width, height, ok := webpPixelSize(data); ok {
		partyMediaSizeCache.Store(mediaURL, [2]int{width, height})
		return width, height, true
	}
	config, _, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil || config.Width < 1 || config.Height < 1 {
		return 0, 0, false
	}
	partyMediaSizeCache.Store(mediaURL, [2]int{config.Width, config.Height})
	return config.Width, config.Height, true
}

func webpPixelSize(data []byte) (int, int, bool) {
	if len(data) < 30 || string(data[0:4]) != "RIFF" || string(data[8:12]) != "WEBP" {
		return 0, 0, false
	}
	switch string(data[12:16]) {
	case "VP8 ":
		if len(data) < 30 || data[23] != 0x9d || data[24] != 0x01 || data[25] != 0x2a {
			return 0, 0, false
		}
		width := int(data[26]) | int(data[27]&0x3f)<<8
		height := int(data[28]) | int(data[29]&0x3f)<<8
		if width < 1 || height < 1 {
			return 0, 0, false
		}
		return width, height, true
	case "VP8L":
		if data[20] != 0x2f {
			return 0, 0, false
		}
		bits := uint32(data[21]) | uint32(data[22])<<8 | uint32(data[23])<<16 | uint32(data[24])<<24
		width := int(bits&0x3fff) + 1
		height := int((bits>>14)&0x3fff) + 1
		return width, height, true
	case "VP8X":
		if len(data) < 30 {
			return 0, 0, false
		}
		width := 1 + (int(data[24]) | int(data[25])<<8 | int(data[26])<<16)
		height := 1 + (int(data[27]) | int(data[28])<<8 | int(data[29])<<16)
		if width < 1 || height < 1 {
			return 0, 0, false
		}
		return width, height, true
	default:
		return 0, 0, false
	}
}

func partyInviteEmail(party Party, greetingName string, cta partyInviteCTA, birthdayPeople []partyBirthdayPerson) (string, string) {
	name := strings.TrimSpace(greetingName)
	if name == "" {
		name = "there"
	}

	primary := normalizePartyThemeColor(party.ThemePrimary, defaultPartyThemePrimary)
	accent := normalizePartyThemeColor(party.ThemeAccent, defaultPartyThemeAccent)
	background := normalizePartyThemeColor(party.ThemeBackground, defaultPartyThemeBackground)
	fontFamily := partyThemeFontFamily(party.ThemeFont)
	primaryBorder := partyThemeRGBA(primary, 0.35)
	primaryBorderSoft := partyThemeRGBA(primary, 0.16)
	primaryBorderMedia := partyThemeRGBA(primary, 0.22)
	primaryBorderCTA := partyThemeRGBA(primary, 0.45)
	primaryWash := partyThemeRGBA(primary, 0.16)
	primaryCTATop := partyThemeRGBA(primary, 0.28)
	primaryCTABottom := partyThemeRGBA(primary, 0.12)

	escapedName := html.EscapeString(name)
	escapedLabel := html.EscapeString(party.Label)
	escapedWhen := html.EscapeString(formatPartyInviteWhen(party.Date))
	escapedWhere := html.EscapeString(partyVenueAddress)
	escapedSummary := html.EscapeString(strings.TrimSpace(party.Summary))
	escapedCTALabel := html.EscapeString(cta.Label)
	escapedCTAURL := html.EscapeString(cta.URL)
	escapedPrimary := html.EscapeString(primary)
	escapedAccent := html.EscapeString(accent)
	escapedBackground := html.EscapeString(background)
	escapedFontFamily := html.EscapeString(fontFamily)

	mediaBlock := partyInviteMediaBlock(party, primaryBorderMedia)

	summaryBlock := ""
	if escapedSummary != "" {
		summaryBlock = fmt.Sprintf(`
        <p style="margin:18px 0 0;color:#f8ecee;font-size:15px;line-height:1.7;white-space:pre-wrap;text-align:left;">%s</p>`, escapedSummary)
	}

	partifulBlock := ""
	if strings.TrimSpace(party.PartifulURL) != "" {
		partifulBlock = fmt.Sprintf(`
        <p style="margin:16px 0 0;color:#d4a8b2;font-size:14px;line-height:1.6;text-align:left;">
          Partiful:
          <a href="%s" style="color:%s;text-decoration:underline;">Open invite</a>
        </p>`, html.EscapeString(party.PartifulURL), escapedAccent)
	}

	birthdayHTML, birthdayText := partyInviteBirthdayBlock(birthdayPeople, party.Date, accent, primaryBorderSoft)

	htmlBody := fmt.Sprintf(`<!doctype html>
<html>
  <head>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Abril+Fatface&family=Archivo+Black&family=Bangers&family=Bebas+Neue&family=Cinzel+Decorative:wght@400;700&family=Cinzel:wght@400;600&family=Dancing+Script:wght@400;700&family=Fredoka:wght@400;600&family=Great+Vibes&family=Lobster&family=Orbitron:wght@400;700&family=Pacifico&family=Playfair+Display:wght@400;700&family=Press+Start+2P&family=Righteous&family=UnifrakturMaguntia&display=swap" rel="stylesheet" />
  </head>
  <body style="margin:0;background:%s;color:#f8ecee;font-family:Georgia,'Times New Roman',serif;">
    <div style="max-width:640px;margin:0 auto;padding:40px 20px;">
      <div style="border:1px solid %s;background:linear-gradient(180deg,%s,%s);padding:36px;box-shadow:0 24px 80px rgba(0,0,0,.45);">
        <p style="margin:0 0 12px;color:%s;font-size:12px;letter-spacing:.28em;text-transform:uppercase;text-align:center;">The JK House</p>
        <h1 style="margin:0;color:%s;font-family:%s;font-size:32px;line-height:1.15;letter-spacing:.06em;text-align:center;">%s</h1>
        %s
        <div style="height:1px;background:linear-gradient(90deg,transparent,%s,transparent);margin:24px 0;"></div>
        <p style="margin:0;color:#d4a8b2;font-size:18px;line-height:1.7;">Hi %s, you're invited!</p>
        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin-top:18px;border-collapse:separate;border-spacing:0;">
          <tr>
            <td width="50%%" valign="top" style="padding-right:6px;">
              <div style="border:1px solid %s;border-radius:14px;background:rgba(3,3,3,.22);padding:14px 16px;">
                <p style="margin:0 0 6px;color:%s;font-size:11px;letter-spacing:.14em;text-transform:uppercase;">When</p>
                <p style="margin:0;color:#f8ecee;font-size:15px;line-height:1.5;">%s</p>
              </div>
            </td>
            <td width="50%%" valign="top" style="padding-left:6px;">
              <div style="border:1px solid %s;border-radius:14px;background:rgba(3,3,3,.22);padding:14px 16px;">
                <p style="margin:0 0 6px;color:%s;font-size:11px;letter-spacing:.14em;text-transform:uppercase;">Where</p>
                <p style="margin:0;color:#f8ecee;font-size:15px;line-height:1.5;">%s</p>
              </div>
            </td>
          </tr>
        </table>
        %s
        %s
        %s
        <div style="margin-top:28px;">
          <a href="%s" style="display:block;box-sizing:border-box;width:100%%;padding:16px 22px;border:1px solid %s;border-radius:14px;background:linear-gradient(180deg,%s,%s);color:#f8ecee;text-decoration:none;font-size:13px;font-weight:bold;letter-spacing:.14em;text-transform:uppercase;text-align:center;">%s</a>
        </div>
      </div>
    </div>
  </body>
</html>`,
		escapedBackground,
		primaryBorder,
		primaryWash,
		escapedBackground,
		escapedAccent,
		escapedPrimary,
		escapedFontFamily,
		escapedLabel,
		mediaBlock,
		escapedPrimary,
		escapedName,
		primaryBorderSoft,
		escapedAccent,
		escapedWhen,
		primaryBorderSoft,
		escapedAccent,
		escapedWhere,
		summaryBlock,
		partifulBlock,
		birthdayHTML,
		escapedCTAURL,
		primaryBorderCTA,
		primaryCTATop,
		primaryCTABottom,
		escapedCTALabel,
	)

	textParts := []string{
		fmt.Sprintf("Hi %s, you're invited!", name),
		"",
		fmt.Sprintf("When: %s", formatPartyInviteWhen(party.Date)),
		fmt.Sprintf("Where: %s", partyVenueAddress),
		"",
		party.Label,
	}
	if summary := strings.TrimSpace(party.Summary); summary != "" {
		textParts = append(textParts, "", summary)
	}
	if birthdayText != "" {
		textParts = append(textParts, "", birthdayText)
	}
	textParts = append(textParts, "", fmt.Sprintf("%s: %s", cta.Label, cta.URL), "")
	textBody := strings.Join(textParts, "\n")

	return htmlBody, textBody
}

func partyCreatedInviteSubject(party Party) string {
	return fmt.Sprintf("You're invited to %s", party.Label)
}

func partyPlusOneInviteSubject(party Party) string {
	return fmt.Sprintf("You're invited to %s at The JK House", party.Label)
}
