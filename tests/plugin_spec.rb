# frozen_string_literal: true

require 'fileutils'
require 'json'

# Full visual & headless-browser matrix for TRMNL Companion 3P Plugin.
# Run with: npm run test:visual
# Capture full gallery (tests/images/*.png + tests/LAYOUT_TESTS.md): npm run layout:report
# Docs: https://github.com/usetrmnl/trmnlp#third-party-plugins
RSpec.describe 'TRMNL Companion 3P Plugin' do
  MARKUP_URL = 'http://localhost:8787/markup'
  IMAGES_DIR = File.expand_path('images', __dir__)

  let(:scenarios) do
    fixture_path = File.expand_path('fixtures/markup-scenarios.json', __dir__)
    raise 'Run `npm run preview:fixtures` before `trmnlp test`.' unless File.exist?(fixture_path)

    JSON.parse(File.read(fixture_path))
  end

  def save_image(filename, screen)
    return unless ENV['SAVE_LAYOUT_IMAGES'] == '1'

    FileUtils.mkdir_p(IMAGES_DIR)
    File.binwrite(File.join(IMAGES_DIR, filename), screen.png_bytes)
  end

  def mock_for(scenario_id)
    bundle = scenarios.fetch(scenario_id)
    {
      MARKUP_URL => {
        json: bundle.merge('merge_variables' => {})
      }
    }
  end

  def wait_for_view(scenario_id, view)
    return nil unless %w[health health_no_sleep_stages screen_time screen_time_no_categories].include?(scenario_id)
    return nil if view == 'quadrant'

    "document.querySelectorAll('.highcharts-container svg').length >= 1"
  end

  scenario_list = [
    { id: 'empty', expected_text: 'Pair' },
    { id: 'combined', expected_text: '8,420' },
    { id: 'combined_screen_only', expected_text: '2h 22m' },
    { id: 'combined_health_only', expected_text: '8,420' },
    { id: 'combined_no_categories', expected_text: '2h 22m' },
    { id: 'health', expected_text: '8,420' },
    { id: 'health_no_sleep_stages', expected_text: '8,420' },
    { id: 'screen_time', expected_text: '2h 22m' },
    { id: 'screen_time_no_categories', expected_text: '2h 22m' },
    { id: 'over_budget', expected_text: '3h 55m' },
    { id: 'sparse', expected_text: '11,250' },
    { id: 'breakdown_combined', expected_text: '2h 22m' },
    { id: 'breakdown_combined_screen_only', expected_text: '2h 22m' },
    { id: 'breakdown_combined_health_only', expected_text: '8,420' },
    { id: 'breakdown_combined_no_categories', expected_text: '2h 22m' },
    { id: 'breakdown_over_budget', expected_text: '3h 55m' },
    { id: 'breakdown_sparse', expected_text: '3h 45m' }
  ]

  devices = %w[og_png og_bwry v2 frame]
  orientations = %w[landscape portrait]
  views = %w[full half_horizontal half_vertical quadrant]

  context 'full device x orientation x view matrix' do
    scenario_list.each do |scenario|
      scenario_id = scenario[:id]
      expected_text = scenario[:expected_text]

      context "[#{scenario_id}]" do
        devices.each do |device|
          orientations.each do |orientation|
            views.each do |view|
              it "renders on #{device} (#{orientation}, #{view})" do
                opts = {
                  view:,
                  device:,
                  orientation:,
                  mocks: mock_for(scenario_id)
                }
                opts[:palette] = 'color-6a' if device == 'frame'
                wait_expr = wait_for_view(scenario_id, view)
                if wait_expr
                  opts[:wait_for] = wait_expr
                  opts[:wait_for_timeout] = 15
                end
                screen = trmnl.render(**opts)
                save_image("#{scenario_id}-#{device}-#{orientation}-#{view}.png", screen)
                expect(screen.text.gsub(/\s+/, ' ')).to include(expected_text)
                expect(screen).to have_no_problems
                expect(screen).to have_no_leaked_text
                expect(screen).to have_ink
              end
            end
          end
        end
      end
    end
  end

  context 'dark mode (full view, og_png landscape)' do
    scenario_list.reject { |scenario| scenario[:id] == 'empty' }.each do |scenario|
      scenario_id = scenario[:id]
      it "renders #{scenario_id} cleanly in dark mode" do
        screen = trmnl.render(
          view: 'full',
          device: 'og_png',
          orientation: 'landscape',
          dark_mode: true,
          wait_for: wait_for_view(scenario_id, 'full'),
          wait_for_timeout: 15,
          mocks: mock_for(scenario_id)
        )
        save_image("#{scenario_id}-dark-landscape-full.png", screen)
        expect(screen.text.gsub(/\s+/, ' ')).to include(scenario[:expected_text])
        expect(screen).to have_no_problems
        expect(screen).to have_ink
      end
    end
  end
end
